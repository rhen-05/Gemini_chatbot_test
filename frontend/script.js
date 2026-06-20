/**
 * Frontend Chatbot Script
 * Handles user input, sends to backend API, and displays responses
 */

// Configuration
const API_ENDPOINT = '/api/chat';
const THINKING_DELAY = 500; // milliseconds

// DOM Elements
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Conversation history - maintained on client side
let conversationHistory = [];

/**
 * Initialize the chatbot
 */
function initChatbot() {
    if (!chatForm || !userInput || !chatBox) {
        console.error('Required DOM elements not found');
        return;
    }
    
    chatForm.addEventListener('submit', handleFormSubmit);
}

/**
 * Handle form submission
 * @param {Event} event - Form submit event
 */
function handleFormSubmit(event) {
    event.preventDefault();
    
    const message = userInput.value.trim();
    
    // Validate input
    if (!message) {
        return;
    }
    
    // Add user message to chat and history
    addMessageToChat(message, 'user');
    conversationHistory.push({
        role: 'user',
        text: message
    });
    
    // Clear input field
    userInput.value = '';
    
    // Show thinking message
    const thinkingId = addMessageToChat('Thinking...', 'model', true);
    
    // Send message to backend with delay for better UX
    setTimeout(() => {
        sendMessageToBackend(thinkingId);
    }, THINKING_DELAY);
}

/**
 * Add message to chat box DOM
 * @param {string} text - Message text
 * @param {string} role - 'user' or 'model'
 * @param {boolean} isTemporary - Whether this is a temporary placeholder
 * @returns {string} - ID of the message element
 */
function addMessageToChat(text, role, isTemporary = false) {
    const messageDiv = document.createElement('div');
    const messageId = `msg-${Date.now()}-${Math.random()}`;
    messageDiv.id = messageId;
    messageDiv.className = `message message-${role}`;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = text;
    
    messageDiv.appendChild(contentDiv);
    
    if (isTemporary) {
        messageDiv.classList.add('message-temporary');
    }
    
    chatBox.appendChild(messageDiv);
    
    // Scroll to bottom
    scrollToBottom();
    
    return messageId;
}

/**
 * Update existing message in chat
 * @param {string} messageId - ID of message element
 * @param {string} newText - New text content
 */
function updateMessage(messageId, newText) {
    const messageElement = document.getElementById(messageId);
    
    if (messageElement) {
        const contentDiv = messageElement.querySelector('.message-content');
        if (contentDiv) {
            contentDiv.textContent = newText;
        }
        messageElement.classList.remove('message-temporary');
    }
}

/**
 * Send message to backend API
 * @param {string} thinkingMessageId - ID of thinking message to replace
 */
async function sendMessageToBackend(thinkingMessageId) {
    try {
        // Prepare request payload
        const payload = {
            conversation: conversationHistory
        };
        
        // Make POST request
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        
        // Check if response is ok
        if (!response.ok) {
            throw new Error(`Server error: ${response.status} ${response.statusText}`);
        }
        
        // Parse response
        const data = await response.json();
        
        // Validate response structure
        if (!data.result) {
            throw new Error('No result in server response');
        }
        
        const aiResponse = data.result.trim();
        
        // Update thinking message with actual response
        updateMessage(thinkingMessageId, aiResponse);
        
        // Add to conversation history
        conversationHistory.push({
            role: 'model',
            text: aiResponse
        });
        
    } catch (error) {
        console.error('Error:', error);
        
        // Determine error message
        let errorMessage = 'Sorry, failed to get response from server.';
        
        if (error instanceof TypeError) {
            errorMessage = 'Network error. Please check your connection.';
        } else if (error instanceof SyntaxError) {
            errorMessage = 'Invalid response from server.';
        }
        
        // Replace thinking message with error
        updateMessage(thinkingMessageId, errorMessage);
    }
}

/**
 * Scroll chat box to bottom
 */
function scrollToBottom() {
    chatBox.scrollTop = chatBox.scrollHeight;
}

/**
 * Clear chat history (optional utility function)
 */
function clearChat() {
    chatBox.innerHTML = '';
    conversationHistory = [];
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChatbot);
} else {
    initChatbot();
}