# Chrome Extension Installation Guide

## Step-by-Step Installation

### 1. Prepare the Extension Files

Make sure you have all the required files in your extension directory:

```
youtube-ai-analyzer/
├── manifest.json
├── popup.html
├── popup.js
├── content.js
├── background.js
├── styles.css
└── backend/
    ├── app.py
    └── requirements.txt
```

### 2. Start the Backend Server

Before installing the extension, you need to start the backend server:

```bash
# Make the startup script executable
chmod +x start_backend.sh

# Run the startup script
./start_backend.sh
```

**Alternative manual setup:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

### 3. Install Ollama (if not already installed)

```bash
# Install Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# Start Ollama service
ollama serve

# Pull required models (in a new terminal)
ollama pull llama2
ollama pull nomic-embed-text
```

### 4. Install the Chrome Extension

1. **Open Chrome Extensions Page**:
   - Type `chrome://extensions/` in your Chrome address bar
   - Or go to Chrome Menu → More Tools → Extensions

2. **Enable Developer Mode**:
   - Toggle the "Developer mode" switch in the top-right corner

3. **Load the Extension**:
   - Click "Load unpacked" button
   - Navigate to your extension directory
   - Select the folder containing `manifest.json`
   - Click "Select Folder"

4. **Verify Installation**:
   - The extension should appear in your extensions list
   - A new icon should appear in your Chrome toolbar (top-right)
   - The icon should be visible when you're on YouTube

### 5. Test the Extension

1. **Navigate to YouTube**:
   - Go to `https://www.youtube.com`
   - Find a video with transcripts enabled
   - Look for the "..." menu below the video
   - Click "Show transcript" to ensure transcripts are available

2. **Use the Extension**:
   - Click the extension icon in your toolbar
   - The popup should open showing "YouTube AI Analyzer"
   - Click "🔍 Analyze Current Video"
   - Wait for processing to complete

3. **Ask Questions**:
   - Once analysis is complete, use the Q&A section
   - Type a question about the video content
   - Click "Ask" to get AI-generated answers

## Troubleshooting

### Extension Not Loading

**Symptoms**: Extension doesn't appear in Chrome extensions list
**Solutions**:
- Check `manifest.json` syntax
- Ensure all required files are present
- Check Chrome console for errors
- Try reloading the extension

### Backend Connection Error

**Symptoms**: "Backend error" messages in extension
**Solutions**:
- Verify backend server is running on port 8000
- Check if Ollama is running
- Test backend manually: `curl http://localhost:8000/health`
- Check CORS settings in backend

### Transcript Not Found

**Symptoms**: "Transcript not available" error
**Solutions**:
- Ensure video has transcripts enabled
- Check if video is age-restricted
- Try refreshing the page
- Use the floating AI button on YouTube page

### AI Responses Not Working

**Symptoms**: Questions return errors or no responses
**Solutions**:
- Check if Ollama models are downloaded
- Verify model names in backend configuration
- Check backend logs for errors
- Ensure sufficient system resources

## Configuration Options

### Backend Configuration

Edit `backend/app.py` to modify:
- Model selection (`llama2`, `mistral`, etc.)
- Chunk size and overlap
- Vector search parameters
- CORS settings

### Extension Configuration

The extension automatically detects:
- YouTube video pages
- Available transcripts
- Backend server status

## Development Mode

For development and testing:

1. **Enable Debug Logging**:
   ```javascript
   // In Chrome DevTools console on extension popup
   localStorage.setItem('debug', 'true');
   ```

2. **Reload Extension**:
   - Go to `chrome://extensions/`
   - Click the refresh icon on your extension
   - This reloads the extension with code changes

3. **View Console Logs**:
   - Right-click extension icon → "Inspect popup"
   - Check Console tab for logs
   - Check Network tab for API calls

## Security Notes

- The extension only works on YouTube domains
- All AI processing happens locally via Ollama
- No data is sent to external services
- Transcripts are processed locally on your machine

## Performance Tips

- Use SSD storage for faster vector operations
- Ensure sufficient RAM for large transcripts
- Close unnecessary browser tabs
- Use appropriate Ollama model sizes for your hardware

## Support

If you encounter issues:

1. Check this troubleshooting guide
2. Review Chrome extension documentation
3. Check FastAPI and LangChain documentation
4. Ensure all dependencies are properly installed
5. Check system requirements and compatibility