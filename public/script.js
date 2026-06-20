/**
 * Enhanced Chatbot Frontend Script
 * Dengan format responsif, ekspresif, dan emoji
 */

const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Conversation history
let conversationHistory = [];

// Configuration
const API_ENDPOINT = '/api/chat';
const TYPING_SPEED = 30; // milliseconds per character
const THINKING_DURATION = 1500; // milliseconds

form.addEventListener('submit', function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  console.log('👤 User message:', userMessage);
  
  if (!userMessage) return;

  // Add user message to chat
  appendMessage('user', userMessage, 'now');
  
  // Add to conversation history
  conversationHistory.push({
    role: 'user',
    text: userMessage
  });
  
  console.log('📋 Conversation history updated:', conversationHistory);
  
  // Clear input
  input.value = '';
  input.focus();

  // Show thinking indicator
  const thinkingMsgId = appendThinkingMessage();
  console.log('💭 Thinking message ID:', thinkingMsgId);

  // Send to backend after brief delay
  setTimeout(() => {
    sendMessageToBackend(thinkingMsgId);
  }, THINKING_DURATION);
});

/**
 * Append message to chat box with emoji and formatting
 * @param {string} sender - 'user' or 'bot'
 * @param {string} text - Message text
 * @param {string} time - Time indicator
 * @returns {string} - Message element ID
 */
function appendMessage(sender, text, time = '') {
  const msgContainer = document.createElement('div');
  const msgId = `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  msgContainer.id = msgId;
  msgContainer.classList.add('message-wrapper', `msg-${sender}`);

  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.innerHTML = '';

  // Add emoji indicator
  const emoji = sender === 'user' ? '👤' : '🤖';
  const emojiSpan = document.createElement('span');
  emojiSpan.className = 'message-emoji';
  emojiSpan.textContent = emoji;

  // Add text content
  const textSpan = document.createElement('span');
  textSpan.className = 'message-text';
  textSpan.textContent = text;

  msg.appendChild(emojiSpan);
  msg.appendChild(textSpan);

  // Add timestamp
  if (time) {
    const timeSpan = document.createElement('span');
    timeSpan.className = 'message-time';
    timeSpan.textContent = time === 'now' ? getTimeString() : time;
    msgContainer.appendChild(timeSpan);
  }

  msgContainer.appendChild(msg);
  chatBox.appendChild(msgContainer);
  scrollToBottom();

  // Add animation
  setTimeout(() => {
    msgContainer.classList.add('visible');
  }, 10);

  return msgId;
}

/**
 * Append thinking indicator with animation
 * @returns {string} - Message element ID
 */
function appendThinkingMessage() {
  const msgContainer = document.createElement('div');
  const msgId = `msg-${Date.now()}-thinking`;
  msgContainer.id = msgId;
  msgContainer.classList.add('message-wrapper', 'msg-bot', 'thinking-message');

  const msg = document.createElement('div');
  msg.classList.add('message', 'bot');

  const emoji = document.createElement('span');
  emoji.className = 'message-emoji';
  emoji.textContent = '🤔';

  const textSpan = document.createElement('span');
  textSpan.className = 'message-text';
  textSpan.innerHTML = '<span class="typing-dots"><span></span><span></span><span></span></span>';

  msg.appendChild(emoji);
  msg.appendChild(textSpan);
  msgContainer.appendChild(msg);
  chatBox.appendChild(msgContainer);

  scrollToBottom();

  setTimeout(() => {
    msgContainer.classList.add('visible');
  }, 10);

  return msgId;
}

/**
 * Update thinking message with actual response
 * @param {string} msgId - Message element ID
 * @param {string} text - Response text
 */
function updateThinkingMessage(msgId, text) {
  const msgElement = document.getElementById(msgId);
  if (!msgElement) return;

  // Remove thinking class
  msgElement.classList.remove('thinking-message');

  // Change emoji
  const emoji = msgElement.querySelector('.message-emoji');
  if (emoji) {
    emoji.textContent = '✨';
    // Trigger animation
    emoji.classList.add('bounce');
  }

  // Type out the response
  const textSpan = msgElement.querySelector('.message-text');
  if (textSpan) {
    textSpan.textContent = '';
    typeMessage(textSpan, text);
  }

  // Add timestamp
  const timeSpan = document.createElement('span');
  timeSpan.className = 'message-time';
  timeSpan.textContent = getTimeString();
  msgElement.appendChild(timeSpan);
}

/**
 * Typing animation effect
 * @param {HTMLElement} element - Element to type into
 * @param {string} text - Text to type
 */
function typeMessage(element, text) {
  element.textContent = '';
  let index = 0;

  function type() {
    if (index < text.length) {
      element.textContent += text.charAt(index);
      index++;
      scrollToBottom();
      setTimeout(type, TYPING_SPEED);
    }
  }

  type();
}

/**
 * Send message to backend API
 * @param {string} thinkingMsgId - ID of thinking message to replace
 */
async function sendMessageToBackend(thinkingMsgId) {
  try {
    const payload = {
      conversation: conversationHistory
    };

    console.log('📤 Sending to backend:', payload);

    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    console.log('📥 Response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('❌ Server error:', errorData);
      throw new Error(`Server Error: ${response.status} - ${errorData.error || response.statusText}`);
    }

    const data = await response.json();
    console.log('✅ Data received:', data);

    if (!data.result) {
      console.error('❌ No result in response:', data);
      throw new Error('No response text received from server');
    }

    const aiResponse = data.result.trim();

    if (!aiResponse) {
      throw new Error('Response text is empty');
    }

    console.log('📝 AI Response:', aiResponse);

    // Update thinking message with actual response
    updateThinkingMessage(thinkingMsgId, aiResponse);

    // Add to conversation history
    conversationHistory.push({
      role: 'model',
      text: aiResponse
    });

  } catch (error) {
    console.error('❌ Error in sendMessageToBackend:', error);
    console.error('Error message:', error.message);

    let errorMessage = '❌ Maaf, gagal mendapat respons dari server. Silakan coba lagi.';

    if (error instanceof TypeError) {
      console.error('Network/Type Error detected');
      errorMessage = '🌐 Error jaringan. Periksa koneksi Anda.';
    } else if (error instanceof SyntaxError) {
      console.error('JSON Parse Error detected');
      errorMessage = '⚠️ Respons tidak valid dari server.';
    } else {
      errorMessage = `❌ Error: ${error.message}`;
    }

    console.log('Showing error message:', errorMessage);

    const msgElement = document.getElementById(thinkingMsgId);
    if (msgElement) {
      msgElement.classList.remove('thinking-message');
      const emoji = msgElement.querySelector('.message-emoji');
      if (emoji) emoji.textContent = '❌';

      const textSpan = msgElement.querySelector('.message-text');
      if (textSpan) {
        textSpan.textContent = errorMessage;
      }
    }
  }
}

/**
 * Get formatted time string
 * @returns {string}
 */
function getTimeString() {
  const now = new Date();
  return now.toLocaleTimeString('id-ID', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
}

/**
 * Scroll chat box to bottom
 */
function scrollToBottom() {
  setTimeout(() => {
    chatBox.scrollTop = chatBox.scrollHeight;
  }, 0);
}
