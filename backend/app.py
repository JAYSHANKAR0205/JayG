from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
import os
import sys

# Add the parent directory to Python path to import your existing code
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Import your existing LangChain and Ollama code
try:
    from langchain_ollama import OllamaLLM, OllamaEmbeddings
    from youtube_transcript_api import YouTubeTranscriptApi, TranscriptsDisabled
    from langchain.text_splitter import RecursiveCharacterTextSplitter
    from langchain_community.vectorstores import FAISS
    from langchain_core.prompts import PromptTemplate
    from langchain_core.output_parsers import StrOutputParser
    from langchain_core.runnables import RunnablePassthrough, RunnableLambda, RunnableParallel
except ImportError as e:
    print(f"Warning: Some dependencies not available: {e}")
    # Create mock classes for development
    class MockClass:
        def __init__(self, *args, **kwargs): pass
        def __call__(self, *args, **kwargs): return "Mock response"
    
    OllamaLLM = MockClass
    OllamaEmbeddings = MockClass
    YouTubeTranscriptApi = MockClass
    RecursiveCharacterTextSplitter = MockClass
    FAISS = MockClass
    PromptTemplate = MockClass
    StrOutputParser = MockClass
    RunnablePassthrough = MockClass
    RunnableLambda = MockClass
    RunnableParallel = MockClass

app = FastAPI(title="YouTube AI Analyzer Backend", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["chrome-extension://*", "http://localhost:*", "https://localhost:*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Data models
class VideoRequest(BaseModel):
    video_id: str
    transcript: str
    title: Optional[str] = None
    channel: Optional[str] = None

class QuestionRequest(BaseModel):
    video_id: str
    question: str
    transcript: str

class VideoResponse(BaseModel):
    success: bool
    message: str
    video_id: str
    chunks_count: int
    vector_store_created: bool

class QuestionResponse(BaseModel):
    success: bool
    answer: str
    video_id: str

# Global storage for vector stores (in production, use a proper database)
vector_stores = {}

# Initialize LangChain components
def initialize_langchain():
    try:
        # Initialize Ollama embeddings
        embeddings = OllamaEmbeddings(model="nomic-embed-text")
        
        # Initialize text splitter
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=500,
            chunk_overlap=50
        )
        
        # Initialize prompt template
        prompt_template = PromptTemplate(
            input_variables=["context", "question"],
            template="""
            You are a helpful AI assistant analyzing YouTube video transcripts.
            
            Context from the video transcript:
            {context}
            
            Question: {question}
            
            Please provide a clear, concise answer based on the transcript context.
            If the information is not available in the transcript, say so.
            
            Answer:"""
        )
        
        return embeddings, splitter, prompt_template
    except Exception as e:
        print(f"Error initializing LangChain: {e}")
        return None, None, None

# Process video transcript
@app.post("/process-video", response_model=VideoResponse)
async def process_video(request: VideoRequest):
    try:
        # Initialize LangChain components
        embeddings, splitter, prompt_template = initialize_langchain()
        
        if not all([embeddings, splitter, prompt_template]):
            raise HTTPException(status_code=500, detail="Failed to initialize LangChain components")
        
        # Split transcript into chunks
        chunks = splitter.create_documents([request.transcript])
        
        # Create vector store
        vector_store = FAISS.from_documents(chunks, embeddings)
        
        # Store vector store for this video
        vector_stores[request.video_id] = {
            'vector_store': vector_store,
            'chunks': chunks,
            'transcript': request.transcript
        }
        
        return VideoResponse(
            success=True,
            message="Video processed successfully",
            video_id=request.video_id,
            chunks_count=len(chunks),
            vector_store_created=True
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing video: {str(e)}")

# Ask questions about a video
@app.post("/ask-question", response_model=QuestionResponse)
async def ask_question(request: QuestionRequest):
    try:
        # Check if vector store exists for this video
        if request.video_id not in vector_stores:
            # Process the video first if not already done
            await process_video(VideoRequest(
                video_id=request.video_id,
                transcript=request.transcript
            ))
        
        video_data = vector_stores[request.video_id]
        vector_store = video_data['vector_store']
        
        # Initialize LangChain components
        embeddings, splitter, prompt_template = initialize_langchain()
        
        if not all([embeddings, splitter, prompt_template]):
            raise HTTPException(status_code=500, detail="Failed to initialize LangChain components")
        
        # Create retriever
        retriever = vector_store.as_retriever(search_kwargs={"k": 3})
        
        # Get relevant context
        relevant_docs = retriever.invoke(request.question)
        
        # Format context
        def format_context(retrieve_doc):
            context = " /n/n ".join([doc.page_content for doc in retrieve_doc])
            return context
        
        context = format_context(relevant_docs)
        
        # Create the chain
        parallel_chain = RunnableParallel({
            "context": retriever | RunnableLambda(format_context),
            "question": RunnablePassthrough()
        })
        
        # Initialize Ollama LLM
        model = OllamaLLM(model="llama2")  # You can change the model as needed
        
        # Create the final chain
        parser = StrOutputParser()
        prompt_chain = prompt_template | model | parser
        final_chain = parallel_chain | prompt_chain
        
        # Get answer
        answer = final_chain.invoke(request.question)
        
        return QuestionResponse(
            success=True,
            answer=answer,
            video_id=request.video_id
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing question: {str(e)}")

# Health check endpoint
@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "YouTube AI Analyzer Backend"}

# Get video info
@app.get("/video/{video_id}")
async def get_video_info(video_id: str):
    if video_id in vector_stores:
        video_data = vector_stores[video_id]
        return {
            "video_id": video_id,
            "chunks_count": len(video_data['chunks']),
            "transcript_length": len(video_data['transcript']),
            "processed": True
        }
    else:
        raise HTTPException(status_code=404, detail="Video not found")

# Clear video data
@app.delete("/video/{video_id}")
async def clear_video_data(video_id: str):
    if video_id in vector_stores:
        del vector_stores[video_id]
        return {"message": f"Video {video_id} data cleared"}
    else:
        raise HTTPException(status_code=404, detail="Video not found")

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)