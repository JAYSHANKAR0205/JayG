# YouTube AI Transcript Analyzer Chrome Extension

A powerful Chrome extension that analyzes YouTube video transcripts using AI-powered insights and Q&A capabilities. Built with LangChain, Ollama, and modern web technologies.

## Features

- 🎥 **Automatic Transcript Extraction**: Automatically extracts transcripts from YouTube videos
- 🤖 **AI-Powered Analysis**: Uses LangChain and Ollama for intelligent transcript processing
- ❓ **Smart Q&A**: Ask questions about video content and get AI-generated answers
- 📱 **Responsive Design**: Modern, mobile-friendly interface
- 🔍 **Vector Search**: FAISS-based vector search for relevant content retrieval
- ⚡ **Real-time Processing**: Instant analysis and response generation

## Architecture

```
Chrome Extension (Frontend)
├── popup.html - Main extension popup
├── popup.js - Popup logic and UI interactions
├── content.js - YouTube page integration
├── background.js - Background service worker
└── styles.css - Modern responsive styling

Backend Server (Python/FastAPI)
├── app.py - FastAPI server with LangChain integration
├── requirements.txt - Python dependencies
└── LangChain + Ollama integration
```

## Prerequisites

- **Chrome Browser**: Version 88 or higher
- **Python 3.8+**: For backend server
- **Ollama**: Local LLM server running
- **YouTube Transcripts**: Videos must have transcripts enabled

## Installation

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start Ollama (in a separate terminal)
ollama serve

# Pull required models
ollama pull llama2
ollama pull nomic-embed-text

# Start the backend server
python app.py
```

The backend will be available at `http://localhost:8000`

### 2. Chrome Extension Installation

1. **Open Chrome Extensions Page**:
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)

2. **Load Extension**:
   - Click "Load unpacked"
   - Select the extension directory (containing `manifest.json`)

3. **Verify Installation**:
   - The extension icon should appear in your Chrome toolbar
   - Navigate to any YouTube video page

## Usage

### Basic Workflow

1. **Navigate to YouTube Video**:
   - Go to any YouTube video with transcripts enabled
   - The extension will automatically detect the video

2. **Analyze Video**:
   - Click the extension icon
   - Click "🔍 Analyze Current Video"
   - Wait for transcript processing

3. **Ask Questions**:
   - Use the Q&A section to ask questions about the video
   - Get AI-generated answers based on transcript content

### Advanced Features

- **Floating AI Button**: A floating button appears on YouTube pages for quick access
- **Auto-extraction**: Transcripts are automatically extracted when pages load
- **Context-aware Answers**: AI responses are based on relevant transcript segments
- **Vector Search**: Intelligent content retrieval using FAISS embeddings

## Configuration

### Backend Settings

The backend can be configured via environment variables:

```bash
export OLLAMA_BASE_URL=http://localhost:11434
export OLLAMA_MODEL=llama2
export EMBEDDING_MODEL=nomic-embed-text
export CHUNK_SIZE=500
export CHUNK_OVERLAP=50
```

### Extension Settings

Access extension settings through the popup interface:

- **Backend URL**: Configure backend server address
- **Model Selection**: Choose different Ollama models
- **Auto-extraction**: Enable/disable automatic transcript extraction

## API Endpoints

### Backend API

- `POST /process-video` - Process video transcript
- `POST /ask-question` - Ask questions about video content
- `GET /health` - Health check
- `GET /video/{video_id}` - Get video information
- `DELETE /video/{video_id}` - Clear video data

### Request Examples

```bash
# Process video
curl -X POST "http://localhost:8000/process-video" \
  -H "Content-Type: application/json" \
  -d '{
    "video_id": "fe7O7mnJ6VE",
    "transcript": "Video transcript content...",
    "title": "Video Title",
    "channel": "Channel Name"
  }'

# Ask question
curl -X POST "http://localhost:8000/ask-question" \
  -H "Content-Type: application/json" \
  -d '{
    "video_id": "fe7O7mnJ6VE",
    "question": "What is the main topic of this video?",
    "transcript": "Video transcript content..."
  }'
```

## Development

### Project Structure

```
youtube-ai-analyzer/
├── manifest.json          # Chrome extension manifest
├── popup.html            # Extension popup interface
├── popup.js              # Popup logic
├── content.js            # YouTube page integration
├── background.js         # Background service worker
├── styles.css            # Styling
├── backend/              # Python backend
│   ├── app.py           # FastAPI server
│   └── requirements.txt  # Python dependencies
└── README.md             # This file
```

### Adding New Features

1. **Frontend**: Modify `popup.js` and `popup.html`
2. **Content Script**: Update `content.js` for YouTube integration
3. **Backend**: Extend `app.py` with new API endpoints
4. **Styling**: Update `styles.css` for UI changes

### Testing

```bash
# Backend tests
cd backend
python -m pytest

# Frontend tests (if using testing framework)
npm test  # If you add npm testing
```

## Troubleshooting

### Common Issues

1. **Transcript Not Found**:
   - Ensure video has transcripts enabled
   - Check if video is age-restricted or private

2. **Backend Connection Error**:
   - Verify backend server is running on port 8000
   - Check CORS settings
   - Ensure Ollama is running

3. **Extension Not Loading**:
   - Check Chrome console for errors
   - Verify manifest.json syntax
   - Reload extension after changes

4. **AI Responses Not Working**:
   - Check Ollama model availability
   - Verify model names in configuration
   - Check backend logs for errors

### Debug Mode

Enable debug logging:

```javascript
// In popup.js or content.js
localStorage.setItem('debug', 'true');
```

## Security Considerations

- **Local Processing**: All AI processing happens locally via Ollama
- **Data Privacy**: Transcripts are processed locally, not sent to external services
- **CORS**: Backend configured for Chrome extension origins only
- **Input Validation**: All inputs are validated via Pydantic models

## Performance Optimization

- **Chunking**: Transcripts are split into optimal chunks for processing
- **Caching**: Vector stores are cached in memory for faster queries
- **Async Processing**: Non-blocking operations for better user experience
- **Lazy Loading**: Components load only when needed

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues and questions:

1. Check the troubleshooting section
2. Review Chrome extension documentation
3. Check FastAPI and LangChain documentation
4. Open an issue on GitHub

## Roadmap

- [ ] **Multi-language Support**: Support for non-English transcripts
- [ ] **Batch Processing**: Process multiple videos simultaneously
- [ ] **Export Features**: Export analysis results to various formats
- [ ] **Advanced Analytics**: Sentiment analysis, topic modeling
- [ ] **User Accounts**: Save analysis history and preferences
- [ ] **Mobile App**: React Native mobile application
- [ ] **API Rate Limiting**: Implement proper rate limiting
- [ ] **Database Integration**: Persistent storage for video data
- [ ] **Real-time Updates**: WebSocket support for live updates
- [ ] **Plugin System**: Extensible architecture for custom features
