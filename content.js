// Content script for YouTube pages
console.log('YouTube AI Analyzer: Content script loaded');

// Function to extract video information
function extractVideoInfo() {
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
        
        // Get video ID from URL
        const videoId = new URLSearchParams(window.location.search).get('v');
        
        return {
            title,
            channel,
            duration,
            videoId,
            url: window.location.href
        };
    } catch (error) {
        console.error('Error extracting video info:', error);
        return null;
    }
}

// Function to extract transcript from YouTube's transcript panel
function extractTranscript() {
    try {
        let transcript = '';
        
        // Method 1: Try to get from transcript panel
        const transcriptItems = document.querySelectorAll('ytd-transcript-segment-renderer');
        
        if (transcriptItems.length > 0) {
            transcriptItems.forEach(item => {
                const textElement = item.querySelector('#content-text');
                if (textElement) {
                    transcript += textElement.textContent.trim() + ' ';
                }
            });
        }
        
        // Method 2: Try to get from transcript button if panel is closed
        if (!transcript) {
            const transcriptButton = document.querySelector('button[aria-label*="transcript"]');
            if (transcriptButton) {
                // Click to open transcript panel
                transcriptButton.click();
                
                // Wait a bit and try again
                setTimeout(() => {
                    const newTranscriptItems = document.querySelectorAll('ytd-transcript-segment-renderer');
                    newTranscriptItems.forEach(item => {
                        const textElement = item.querySelector('#content-text');
                        if (textElement) {
                            transcript += textElement.textContent.trim() + ' ';
                        }
                    });
                }, 1000);
            }
        }
        
        return transcript.trim();
    } catch (error) {
        console.error('Error extracting transcript:', error);
        return '';
    }
}

// Function to get complete video data
function getCompleteVideoData() {
    const videoInfo = extractVideoInfo();
    const transcript = extractTranscript();
    
    return {
        ...videoInfo,
        transcript,
        timestamp: new Date().toISOString()
    };
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'extractVideoData') {
        const videoData = getCompleteVideoData();
        sendResponse(videoData);
    }
    
    if (request.action === 'getTranscript') {
        const transcript = extractTranscript();
        sendResponse({ transcript });
    }
    
    if (request.action === 'getVideoInfo') {
        const videoInfo = extractVideoInfo();
        sendResponse(videoInfo);
    }
});

// Auto-extract transcript when page loads
let transcriptExtracted = false;

function autoExtractTranscript() {
    if (transcriptExtracted) return;
    
    // Wait for page to fully load
    setTimeout(() => {
        const transcript = extractTranscript();
        if (transcript) {
            transcriptExtracted = true;
            console.log('YouTube AI Analyzer: Auto-extracted transcript');
            
            // Store transcript in local storage for popup access
            chrome.storage.local.set({
                currentTranscript: transcript,
                videoId: new URLSearchParams(window.location.search).get('v'),
                timestamp: new Date().toISOString()
            });
        }
    }, 3000); // Wait 3 seconds for page to load
}

// Run auto-extraction when page loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoExtractTranscript);
} else {
    autoExtractTranscript();
}

// Also run when navigating to new videos
let currentUrl = window.location.href;
const observer = new MutationObserver(() => {
    if (window.location.href !== currentUrl) {
        currentUrl = window.location.href;
        transcriptExtracted = false;
        setTimeout(autoExtractTranscript, 2000);
    }
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});

// Add a floating button to manually extract transcript
function addFloatingButton() {
    if (document.getElementById('youtube-ai-analyzer-btn')) return;
    
    const button = document.createElement('div');
    button.id = 'youtube-ai-analyzer-btn';
    button.innerHTML = '🤖 AI';
    button.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        width: 50px;
        height: 50px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        z-index: 10000;
        font-size: 18px;
        font-weight: bold;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        transition: all 0.3s ease;
    `;
    
    button.addEventListener('mouseenter', () => {
        button.style.transform = 'scale(1.1)';
        button.style.boxShadow = '0 6px 20px rgba(0,0,0,0.4)';
    });
    
    button.addEventListener('mouseleave', () => {
        button.style.transform = 'scale(1)';
        button.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
    });
    
    button.addEventListener('click', () => {
        const videoData = getCompleteVideoData();
        console.log('YouTube AI Analyzer: Manual extraction', videoData);
        
        // Store in local storage
        chrome.storage.local.set({
            currentTranscript: videoData.transcript,
            videoInfo: videoData,
            timestamp: new Date().toISOString()
        });
        
        // Visual feedback
        button.style.background = '#28a745';
        button.innerHTML = '✅';
        setTimeout(() => {
            button.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
            button.innerHTML = '🤖 AI';
        }, 2000);
    });
    
    document.body.appendChild(button);
}

// Add floating button after page loads
setTimeout(addFloatingButton, 2000);