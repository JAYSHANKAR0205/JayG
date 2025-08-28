class YouTubeAnalyzer {
    constructor() {
        this.currentVideoId = null;
        this.transcript = null;
        this.vectorStore = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.checkCurrentTab();
    }

    bindEvents() {
        document.getElementById('analyzeBtn').addEventListener('click', () => this.analyzeCurrentVideo());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearData());
        document.getElementById('askBtn').addEventListener('click', () => this.askQuestion());
        
        // Enter key support for question input
        document.getElementById('questionInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.askQuestion();
            }
        });
    }

    async checkCurrentTab() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab.url && tab.url.includes('youtube.com/watch')) {
                this.currentVideoId = this.extractVideoId(tab.url);
                this.updateStatus('Ready to analyze', 'ready');
                this.showVideoInfo(tab);
            } else {
                this.updateStatus('Please navigate to a YouTube video', 'error');
                document.getElementById('analyzeBtn').disabled = true;
            }
        } catch (error) {
            console.error('Error checking current tab:', error);
            this.updateStatus('Error checking tab', 'error');
        }
    }

    extractVideoId(url) {
        const urlObj = new URL(url);
        return urlObj.searchParams.get('v');
    }

    async analyzeCurrentVideo() {
        if (!this.currentVideoId) {
            this.updateStatus('No video ID found', 'error');
            return;
        }

        this.updateStatus('Analyzing video...', 'analyzing');
        document.getElementById('analyzeBtn').disabled = true;

        try {
            // Get video info and transcript
            const videoData = await this.getVideoData();
            this.transcript = videoData.transcript;
            
            // Send to backend for processing
            const processedData = await this.processWithBackend(videoData);
            
            this.updateStatus('Analysis complete!', 'ready');
            this.showVideoInfo(videoData);
            this.showTranscript();
            this.showQASection();
            
            // Store processed data
            this.vectorStore = processedData.vectorStore;
            
        } catch (error) {
            console.error('Analysis error:', error);
            this.updateStatus('Analysis failed: ' + error.message, 'error');
        } finally {
            document.getElementById('analyzeBtn').disabled = false;
        }
    }

    async getVideoData() {
        // Inject script to get video data from YouTube page
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        const results = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            function: this.extractVideoData
        });

        const videoData = results[0].result;
        
        if (!videoData.transcript) {
            throw new Error('Transcript not available for this video');
        }

        return videoData;
    }

    async processWithBackend(videoData) {
        const response = await fetch('http://localhost:8000/process-video', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                video_id: this.currentVideoId,
                transcript: videoData.transcript,
                title: videoData.title,
                channel: videoData.channel
            })
        });

        if (!response.ok) {
            throw new Error(`Backend error: ${response.statusText}`);
        }

        return await response.json();
    }

    async askQuestion() {
        const question = document.getElementById('questionInput').value.trim();
        if (!question) return;

        if (!this.vectorStore) {
            this.updateStatus('Please analyze a video first', 'error');
            return;
        }

        const askBtn = document.getElementById('askBtn');
        const originalText = askBtn.textContent;
        askBtn.innerHTML = '<span class="loading"></span> Asking...';
        askBtn.disabled = true;

        try {
            const answer = await this.getAnswerFromBackend(question);
            this.displayAnswer(answer);
        } catch (error) {
            console.error('Error asking question:', error);
            this.displayAnswer('Error: ' + error.message);
        } finally {
            askBtn.textContent = originalText;
            askBtn.disabled = false;
        }
    }

    async getAnswerFromBackend(question) {
        const response = await fetch('http://localhost:8000/ask-question', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                video_id: this.currentVideoId,
                question: question,
                transcript: this.transcript
            })
        });

        if (!response.ok) {
            throw new Error(`Backend error: ${response.statusText}`);
        }

        const data = await response.json();
        return data.answer;
    }

    displayAnswer(answer) {
        const answerDisplay = document.getElementById('answerDisplay');
        answerDisplay.textContent = answer;
        answerDisplay.style.display = 'block';
    }

    showVideoInfo(videoData) {
        document.getElementById('videoTitle').textContent = videoData.title || 'Unknown';
        document.getElementById('videoChannel').textContent = videoData.channel || 'Unknown';
        document.getElementById('videoDuration').textContent = videoData.duration || 'Unknown';
        document.getElementById('videoInfo').style.display = 'block';
    }

    showTranscript() {
        const transcriptContent = document.getElementById('transcriptContent');
        if (this.transcript) {
            transcriptContent.textContent = this.transcript.substring(0, 500) + '...';
            document.getElementById('transcriptSection').style.display = 'block';
        }
    }

    showQASection() {
        document.getElementById('qaSection').style.display = 'block';
    }

    updateStatus(message, type) {
        const statusText = document.querySelector('.status-text');
        const statusDot = document.querySelector('.status-dot');
        
        statusText.textContent = message;
        statusDot.className = 'status-dot ' + type;
    }

    clearData() {
        this.transcript = null;
        this.vectorStore = null;
        this.currentVideoId = null;
        
        document.getElementById('videoInfo').style.display = 'none';
        document.getElementById('qaSection').style.display = 'none';
        document.getElementById('transcriptSection').style.display = 'none';
        document.getElementById('answerDisplay').textContent = '';
        document.getElementById('questionInput').value = '';
        
        this.updateStatus('Data cleared', 'ready');
    }
}

// Function to extract video data from YouTube page
function extractVideoData() {
    try {
        // Get video title
        const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer');
        const title = titleElement ? titleElement.textContent.trim() : 'Unknown Title';
        
        // Get channel name
        const channelElement = document.querySelector('ytd-channel-name yt-formatted-string.ytd-channel-name');
        const channel = channelElement ? channelElement.textContent.trim() : 'Unknown Channel';
        
        // Get video duration
        const durationElement = document.querySelector('span.ytp-time-duration');
        const duration = durationElement ? durationElement.textContent.trim() : 'Unknown Duration';
        
        // Try to get transcript from YouTube's transcript panel
        let transcript = '';
        const transcriptItems = document.querySelectorAll('ytd-transcript-segment-renderer');
        
        if (transcriptItems.length > 0) {
            transcriptItems.forEach(item => {
                const textElement = item.querySelector('#content-text');
                if (textElement) {
                    transcript += textElement.textContent.trim() + ' ';
                }
            });
        }
        
        return {
            title,
            channel,
            duration,
            transcript: transcript.trim()
        };
    } catch (error) {
        console.error('Error extracting video data:', error);
        return {
            title: 'Error',
            channel: 'Error',
            duration: 'Error',
            transcript: ''
        };
    }
}

// Initialize the analyzer when popup opens
document.addEventListener('DOMContentLoaded', () => {
    new YouTubeAnalyzer();
});