let currentRole = 'student';
let isLoginMode = true;
let currentChatId = null;
let chats = {};
try {
    const savedChats = localStorage.getItem('chats');
    if (savedChats) chats = JSON.parse(savedChats);
} catch (e) {
    console.error("Corrupted chat history, resetting...", e);
    localStorage.removeItem('chats');
    chats = {};
}
let currentDocumentText = "";
let currentAbortController = null;
let typingInterval = null;
let recognition = null;
let isRecording = false;

// Check for existing session
window.onload = function () {
    console.log("%c>>> SYSTEM: API TRACE MODE ACTIVE (v2.7) <<<", "color: #7c3aed; font-weight: bold; font-size: 1.2rem;");
    loadSettings();
    const user = localStorage.getItem('user');
    if (user) {
        document.getElementById('auth-section').classList.add('hidden');
        document.getElementById('dashboard-section').classList.remove('hidden');
        const displayName = document.getElementById('user-display-name');
        const avatar = document.querySelector('.avatar-circle');
        const name = user.split('@')[0];
        if (displayName) displayName.innerText = name;
        if (avatar) avatar.innerText = name.substring(0, 2).toUpperCase();

        renderChatHistory();

        // Resume last chat or start new one
        const lastChatId = localStorage.getItem('lastChatId');
        if (lastChatId && chats[lastChatId]) {
            loadChat(lastChatId);
        } else {
            startNewChat();
        }
    }
}

function startNewChat() {
    console.log("Creating new session...");
    // Generate a truly unique ID
    currentChatId = "chat_" + Date.now() + "_" + Math.floor(Math.random() * 1000);

    chats[currentChatId] = {
        id: currentChatId,
        title: "New Chat Session",
        context: "",
        messages: []
    };

    saveChats();
    localStorage.setItem('lastChatId', currentChatId);

    // UI Updates
    renderChatHistory();
    loadChat(currentChatId);

    // Visual Pulse for User
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        sidebar.style.boxShadow = "inset 0 0 20px rgba(124, 58, 237, 0.2)";
        setTimeout(() => sidebar.style.boxShadow = "none", 500);
    }
}

function saveChats() {
    localStorage.setItem('chats', JSON.stringify(chats));
}

function renderChatHistory() {
    const history = document.getElementById('chat-history');
    if (!history) return;
    history.innerHTML = "";

    const sortedIds = Object.keys(chats).sort((a, b) => {
        const timeA = parseInt(a.split('_')[1]) || 0;
        const timeB = parseInt(b.split('_')[1]) || 0;
        return timeB - timeA;
    });

    sortedIds.forEach(id => {
        const chat = chats[id];
        const item = document.createElement('div');
        item.className = `chat-item ${id === currentChatId ? 'active' : ''}`;
        item.innerHTML = `
            <span class="chat-title">${chat.title}</span>
            <i class="fas fa-trash delete-chat-icon" onclick="deleteChatSession(event, '${id}')"></i>
        `;
        item.onclick = () => loadChat(id);
        history.appendChild(item);
    });
}

function loadChat(id) {
    console.log("Loading chat:", id);
    currentChatId = id;
    localStorage.setItem('lastChatId', id);
    const chat = chats[id];
    currentDocumentText = chat.context;

    const chatArea = document.getElementById('chat-area');
    if (!chatArea) return;
    chatArea.innerHTML = "";

    if (chat.messages.length === 0) {
        const welcomeDiv = document.createElement('div');
        welcomeDiv.className = 'ai-message message';
        welcomeDiv.innerHTML = `
            <div style="font-size: 1.25rem; font-weight: 700; margin-bottom: 0.5rem;">New Chat Started ✨</div>
            Ready for a new document! Upload a PDF or Image to begin analysis.
        `;
        chatArea.appendChild(welcomeDiv);
    } else {
        chat.messages.forEach(msg => {
            addMessageUI(msg.text, msg.sender, msg.imageUrl);
        });
    }

    renderChatHistory();
}

function deleteChatSession(event, id) {
    event.stopPropagation();
    if (confirm("Delete this chat?")) {
        delete chats[id];
        saveChats();
        if (currentChatId === id) {
            startNewChat();
        } else {
            renderChatHistory();
        }
    }
}

function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    const title = document.querySelector('.auth-card h1');
    const p = document.querySelector('.auth-card p');
    const btn = document.querySelector('.auth-btn');
    const toggleLink = document.getElementById('auth-toggle-link');
    const toggleText = document.getElementById('auth-toggle-text');

    if (isLoginMode) {
        title.innerText = "Welcome Back";
        p.innerText = "Sign in to your AI Document Analyzer account";
        btn.innerText = "Sign In";
        toggleText.innerText = "Don't have an account? ";
        toggleLink.innerText = "Sign up";
    } else {
        title.innerText = "Create Account";
        p.innerText = "Join the AI Document Analyzer community";
        btn.innerText = "Sign Up";
        toggleText.innerText = "Already have an account? ";
        toggleLink.innerText = "Sign in";
    }
}

function setRole(role) {
    currentRole = role;
    document.querySelectorAll('.role-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.innerText.toLowerCase() === role) {
            btn.classList.add('active');
        }
    });
}

function login() {
    const email = document.getElementById('email').value;
    const btn = document.querySelector('.auth-btn');
    if (email) {
        btn.classList.add('btn-loading');
        btn.innerHTML = '<div class="spinner"></div> Signing in...';

        setTimeout(() => {
            localStorage.setItem('user', email);
            document.getElementById('auth-section').classList.add('hidden');
            document.getElementById('dashboard-section').classList.remove('hidden');
            const displayName = document.getElementById('user-display-name');
            const avatar = document.querySelector('.avatar-circle');
            const name = email.split('@')[0];
            if (displayName) displayName.innerText = name;
            if (avatar) avatar.innerText = name.substring(0, 2).toUpperCase();
            btn.classList.remove('btn-loading');
            btn.innerText = isLoginMode ? "Sign In" : "Sign Up";
            renderChatHistory();
            startNewChat();
        }, 800);
    } else {
        alert("Please enter an email");
    }
}

function logout() {
    if (confirm("Logout and clear all local sessions?")) {
        localStorage.removeItem('user');
        localStorage.removeItem('chats');
        localStorage.removeItem('lastChatId');
        location.reload();
    }
}

function toggleTheme() {
    const html = document.documentElement;
    const themeIcon = document.getElementById('theme-icon');
    const currentTheme = html.getAttribute('data-theme');

    if (currentTheme === 'dark') {
        html.setAttribute('data-theme', 'light');
        themeIcon.classList.replace('fa-moon', 'fa-sun');
        localStorage.setItem('theme', 'light');

        // Add rotation animation
        themeIcon.style.transform = 'rotate(360deg)';
        setTimeout(() => themeIcon.style.transform = 'rotate(0deg)', 400);
    } else {
        html.setAttribute('data-theme', 'dark');
        themeIcon.classList.replace('fa-sun', 'fa-moon');
        localStorage.setItem('theme', 'dark');

        // Add rotation animation
        themeIcon.style.transform = 'rotate(-360deg)';
        setTimeout(() => themeIcon.style.transform = 'rotate(0deg)', 400);
    }
}

// Load saved theme on page load
window.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    const themeIcon = document.getElementById('theme-icon');
    if (themeIcon) {
        themeIcon.className = savedTheme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    }
});

function toggleDropdown() {
    const menu = document.getElementById('options-menu');
    if (menu) menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
}

function openShareModal() {
    const modal = document.getElementById('share-modal');
    if (modal) modal.classList.remove('hidden');
    toggleDropdown();
}

function closeShareModal() {
    const modal = document.getElementById('share-modal');
    if (modal) modal.classList.add('hidden');
}

function triggerFileUpload() {
    document.getElementById('file-upload').click();
}

document.getElementById('file-upload').onchange = async function (e) {
    const files = e.target.files;
    if (files.length > 0) {
        const file = files[0];
        const plusIcon = document.querySelector('.icon-btn .fa-plus');
        if (plusIcon) plusIcon.className = 'fas fa-spinner fa-spin';

        addMessage(`Analyzing ${file.name}...`, 'user');

        const formData = new FormData();
        formData.append('file', file);

        if (currentAbortController) currentAbortController.abort();
        currentAbortController = new AbortController();
        const stopBtn = document.getElementById('stop-btn');
        const sendBtn = document.getElementById('send-btn');
        if (stopBtn) stopBtn.classList.remove('hidden');
        if (sendBtn) sendBtn.classList.add('hidden');

        try {
            const response = await fetch('http://127.0.0.1:5000/api/upload', {
                method: 'POST',
                body: formData,
                signal: currentAbortController.signal
            });
            const data = await response.json();

            if (response.ok) {
                currentDocumentText = data.text_preview;
                if (currentChatId) {
                    chats[currentChatId].context = currentDocumentText;
                    chats[currentChatId].title = file.name;
                    saveChats();
                    renderChatHistory();
                }

                if (file.type.startsWith('image/')) {
                    const reader = new FileReader();
                    reader.onload = function (e) {
                        addMessage("Analyzed image!", 'ai', e.target.result);
                        addMessage(data.text_preview, 'ai');
                    };
                    reader.readAsDataURL(file);
                } else {
                    addMessage("Analyzed document. Ask me anything!", 'ai');
                }
            } else {
                addMessage("Upload failed: " + data.message, 'ai');
            }
        } catch (error) {
            if (error.name === 'AbortError') {
                addMessage("Upload cancelled.", 'ai');
            } else {
                addMessage("Backend error. Is it running?", 'ai');
            }
        } finally {
            if (plusIcon) plusIcon.className = 'fas fa-plus';
            if (stopBtn) stopBtn.classList.add('hidden');
            if (sendBtn) sendBtn.classList.remove('hidden');
            currentAbortController = null;
        }
    }
};

async function sendMessage() {
    const input = document.getElementById('user-input');
    const text = input.value;
    if (!text.trim()) return;

    addMessage(text, 'user');
    input.value = '';

    showTypingIndicator();

    if (currentAbortController) currentAbortController.abort();
    currentAbortController = new AbortController();
    const stopBtn = document.getElementById('stop-btn');
    const sendBtn = document.getElementById('send-btn');
    if (stopBtn) stopBtn.classList.remove('hidden');
    if (sendBtn) sendBtn.classList.add('hidden');

    try {
        const customKey = localStorage.getItem('custom_api_key');
        const preferredModel = localStorage.getItem('preferred_model') || 'gemini-2.0-flash-lite';

        console.log("[DEBUG] Custom Key found in storage:", customKey ? "YES (Starts with: " + customKey.substring(0, 5) + "...)" : "NO");
        console.log("[DEBUG] Preferred Model:", preferredModel);

        const headers = { 'Content-Type': 'application/json' };
        if (customKey) {
            headers['X-Gemini-API-Key'] = customKey;
            headers['X-Preferred-Model'] = preferredModel;
            console.log("[DEBUG] Headers being sent:", headers);
        } else {
            console.log("[DEBUG] No custom key found, using SERVER key.");
        }

        const response = await fetch('http://127.0.0.1:5000/api/chat', {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({
                context: currentDocumentText,
                question: text,
                stream: true,
                model: preferredModel // Also send in body as backup
            }),
            signal: currentAbortController.signal
        });

        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.message || 'Server error');
        }

        hideTypingIndicator();

        // Prepare UI for streaming
        const streamContainer = addMessageUI("", 'ai', null, false, true);
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullAnswer = "";

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            console.log("Received chunk:", chunk);
            if (!fullAnswer && chunk) {
                // First chunk received!
                console.log("FIRST CHUNK!");
            }
            fullAnswer += chunk;

            // Update UI in real-time
            updateStreamingMessage(streamContainer, fullAnswer);
        }

        // Finalize message storage
        if (currentChatId) {
            chats[currentChatId].messages.push({ text: fullAnswer, sender: 'ai' });
            saveChats();
        }

    } catch (error) {
        hideTypingIndicator();
        if (error.name === 'AbortError') {
            addMessage("Request stopped.", 'ai');
        } else {
            addMessage("Error: " + error.message, 'ai');
        }
    } finally {
        if (stopBtn) stopBtn.classList.add('hidden');
        if (sendBtn) sendBtn.classList.remove('hidden');
        currentAbortController = null;
    }
}

function stopRequest() {
    if (currentAbortController) {
        currentAbortController.abort();
    }
    if (typingInterval) {
        clearInterval(typingInterval);
        typingInterval = null;
    }
    hideTypingIndicator();
    const stopBtn = document.getElementById('stop-btn');
    const sendBtn = document.getElementById('send-btn');
    if (stopBtn) stopBtn.classList.add('hidden');
    if (sendBtn) sendBtn.classList.remove('hidden');
}

document.getElementById('user-input').onkeypress = function (e) {
    if (e.key === 'Enter') {
        sendMessage();
    }
};

function showTypingIndicator() {
    const chatArea = document.getElementById('chat-area');
    if (!chatArea) return;
    const indicator = document.createElement('div');
    indicator.id = 'typing-indicator';
    indicator.className = 'typing-indicator ai-message';
    indicator.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    chatArea.appendChild(indicator);
    chatArea.scrollTop = chatArea.scrollHeight;
}

function hideTypingIndicator() {
    const indicator = document.getElementById('typing-indicator');
    if (indicator) indicator.remove();
}

// Voice Input Logic
function initSpeechRecognition() {
    window.SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (window.SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = true; // Keep listening until stopped
        recognition.interimResults = true; // Show results as they happen
        recognition.lang = 'en-US';

        recognition.onstart = () => {
            isRecording = true;
            document.getElementById('mic-btn').classList.add('recording');
            // Optional: Clear input when starting new recording
            // document.getElementById('user-input').value = '';
        };

        recognition.onresult = (event) => {
            let transcript = '';
            for (let i = 0; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }

            const input = document.getElementById('user-input');
            if (input) {
                input.value = transcript;
            }
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            isRecording = false;
            stopVoiceInput();

            let message = "Voice error: " + event.error;
            if (event.error === 'not-allowed') {
                message = "Microphone access denied. Please click the 'Lock' icon next to the URL and allow microphone access.";
            } else if (event.error === 'no-speech') {
                message = "No speech detected. Please speak more clearly.";
            } else if (event.error === 'network') {
                message = "Network error during voice recognition. Troubleshooting:\n1. Check your internet connection.\n2. **Brave Users**: Brave blocks Google's voice services by default. Please use Google Chrome for voice input.\n3. If using a VPN, try disabling it.\n4. Refresh the page and try again.";
            }

            showAppNotification(message, 'error');
        };

        recognition.onend = () => {
            console.log('Speech recognition service disconnected');
            if (isRecording) {
                // If it ended unexpectedly while we thought it was recording
                stopVoiceInput();
            }
        };
    } else {
        console.warn('Speech Recognition not supported in this browser.');
    }
}

function toggleVoiceInput() {
    if (!recognition) initSpeechRecognition();
    if (!recognition) {
        alert("Your browser doesn't support Voice Input.");
        return;
    }

    if (isRecording) {
        recognition.stop();
    } else {
        recognition.start();
    }
}

function stopVoiceInput() {
    isRecording = false;
    const micBtn = document.getElementById('mic-btn');
    if (micBtn) micBtn.classList.remove('recording');
}

function showAppNotification(message, type = 'info') {
    // Basic fallback using addMessageUI to show the error in chat
    addMessageUI(`[${type.toUpperCase()}] ${message}`, 'ai');
}

// Logout Logic
function showLogoutModal() {
    const modal = document.getElementById('logout-modal');
    if (modal) modal.style.display = 'flex';
}

function closeLogoutModal() {
    const modal = document.getElementById('logout-modal');
    if (modal) modal.style.display = 'none';
}

function confirmLogout() {
    // Clear any session-related data if necessary
    // chats = {};
    // saveChats();

    // Redirect to login page (assuming index.html handles auth state or there's a separate login.html)
    // For now, we'll just reload or redirect to a splash state
    addMessageUI("Logging you out...", 'ai');
    setTimeout(() => {
        window.location.reload(); // Simple reload for demo, or change to login.html
    }, 1000);
}

function addMessage(text, sender, imageUrl = null) {
    if (currentChatId && text) {
        chats[currentChatId].messages.push({ text, sender, imageUrl });
        if (chats[currentChatId].title === "New Chat" && sender === 'user') {
            chats[currentChatId].title = text.substring(0, 25) + (text.length > 25 ? "..." : "");
        }
        saveChats();
        renderChatHistory();
    }
    addMessageUI(text, sender, imageUrl);
}

function addMessageUI(text, sender, imageUrl = null, isStatic = true, isStream = false) {
    const chatArea = document.getElementById('chat-area');
    const welcomeScreen = document.getElementById('welcome-screen');

    if (welcomeScreen && !welcomeScreen.classList.contains('hidden')) {
        welcomeScreen.classList.add('hidden');
    }

    const msgDiv = document.createElement('div');
    msgDiv.className = `${sender}-message message`;

    if (imageUrl) {
        const img = document.createElement('img');
        img.src = imageUrl;
        img.className = 'message-image';
        msgDiv.appendChild(img);
    }

    const contentDiv = document.createElement('div');
    contentDiv.className = 'markdown-content';
    if (text) {
        contentDiv.innerHTML = marked.parse(text);
    }
    msgDiv.appendChild(contentDiv);

    if (chatArea) {
        chatArea.appendChild(msgDiv);
        chatArea.scrollTop = chatArea.scrollHeight;
    }

    return contentDiv; // Return for streaming updates
}

function updateStreamingMessage(element, text) {
    const chatArea = document.getElementById('chat-area');
    // Using simple text during stream for performance, parse markdown only occasionally or at end
    element.innerHTML = marked.parse(text);
    if (chatArea) chatArea.scrollTop = chatArea.scrollHeight;
}

function typeText(element, text, container) {
    let index = 0;
    // Helper to escape HTML to prevent partial tag rendering issues during typing
    const escapeHtml = (unsafe) => {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    };

    const interval = setInterval(() => {
        typingInterval = interval;
        if (index < text.length) {
            // Append raw text during typing for the typewriter effect
            // We'll replace it with parsed markdown at the end
            element.innerText += text.charAt(index);
            index++;
            container.scrollTop = container.scrollHeight;
        } else {
            clearInterval(interval);
            typingInterval = null;
            // Once typing is done, replace with nice Markdown
            element.innerHTML = marked.parse(text);
        }
    }, 5); // Faster typing speed
}

function filterChats() {
    const query = document.getElementById('chat-search').value.toLowerCase();
    const items = document.querySelectorAll('.chat-item');
    items.forEach(item => {
        const titleEl = item.querySelector('.chat-title');
        if (titleEl) {
            const text = titleEl.innerText.toLowerCase();
            item.style.display = text.includes(query) ? 'flex' : 'none';
        }
    });
}

window.newChat = function () {
    console.log(">>> NEW CHAT BUTTON CLICKED <<<");

    // Immediate UI reset
    const chatArea = document.getElementById('chat-area');
    if (chatArea) {
        chatArea.innerHTML = '<div style="display:flex; flex-direction:column; justify-content:center; align-items:center; height:100%; gap:1rem;"><div class="spinner"></div><div style="color:var(--primary-color); font-weight:500;">Starting Fresh...</div></div>';
    }

    // Clear inputs
    const userInput = document.getElementById('user-input');
    const fileUpload = document.getElementById('file-upload');
    if (userInput) userInput.value = "";
    if (fileUpload) fileUpload.value = "";

    currentDocumentText = "";

    setTimeout(() => {
        startNewChat();
        showToast("New Chat Started! ✨");
    }, 400);
}

function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.innerText = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function pinChat() { alert("Pinned! ✨"); toggleDropdown(); }
function archiveChat() { alert("Archived! 📦"); toggleDropdown(); }
function deleteChat() { deleteChatSession({ stopPropagation: () => { } }, currentChatId); toggleDropdown(); }

// Navigation Functions
function openSearchChats() {
    const searchInput = document.getElementById('chat-search');
    if (searchInput) {
        searchInput.focus();
        searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showToast("🔍 Search your chat history");
    }
}

function openImages() {
    let allImages = [];
    Object.values(chats).forEach(chat => {
        chat.messages.forEach(msg => {
            if (msg.imageUrl) allImages.push(msg.imageUrl);
        });
    });

    let content = "";
    if (allImages.length === 0) {
        content = "<div style='text-align:center; padding: 2rem; color: var(--text-secondary);'><i class='fas fa-image' style='font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;'></i><p>No images found in your chats.</p></div>";
    } else {
        const gridItems = allImages.map(url => `
            <div class="gallery-item" onclick="window.open('${url}', '_blank')">
                <img src="${url}" style="width:100%; height:100%; object-fit:cover; border-radius:8px;">
            </div>
        `).join('');
        content = `<div class="image-gallery-grid">${gridItems}</div>`;
    }

    showModal("📸 Images Gallery", content, [], true);
}

function openApps() {
    showModal(
        "🎯 Apps & Integrations",
        "Connect with third-party apps and services to enhance your document analysis workflow.",
        [
            { text: "Explore Apps", color: "var(--primary-color)" }
        ]
    );
}

function openCodex() {
    showModal(
        "💻 Codex - Code Analysis",
        "Analyze code snippets and programming documents with AI-powered insights and suggestions.",
        [
            { text: "Start Coding", color: "#10a37f" }
        ]
    );
}

function openGPTs() {
    showModal(
        "🤖 Custom GPTs",
        "Create and manage custom AI models tailored to your specific document analysis needs.",
        [
            { text: "Create GPT", color: "var(--primary-color)" }
        ]
    );
}

function openProjects() {
    showModal(
        "📁 Projects Manager",
        "Organize your documents into projects for better workflow management and collaboration.",
        [
            { text: "New Project", color: "var(--primary-color)" }
        ]
    );
}

// Generic Modal Function
function showModal(title, message, buttons = [], isHtml = false) {
    const existingModal = document.getElementById('feature-modal');
    if (existingModal) existingModal.remove();

    const modal = document.createElement('div');
    modal.id = 'feature-modal';
    modal.className = 'modal';
    modal.style.display = 'flex';

    // Support for HTML content or plain text message
    let bodyContent = isHtml ? message : `<p style="color: var(--text-secondary); line-height: 1.6; margin: 1.5rem 0;">${message}</p>`;

    const buttonsHTML = buttons.map(btn =>
        `<button class="modal-btn" style="background: ${btn.color};" onclick="closeFeatureModal()">${btn.text}</button>`
    ).join('');

    modal.innerHTML = `
        <div class="modal-content" onclick="event.stopPropagation()">
            <div class="modal-header">
                <h3>${title}</h3>
                <i class="fas fa-times modal-close" onclick="closeFeatureModal()"></i>
            </div>
            ${bodyContent}
            <div class="modal-buttons" style="${buttons.length === 0 ? 'margin-top: 1rem;' : ''}">
                ${buttonsHTML}
                <button class="modal-btn modal-btn-secondary" onclick="closeFeatureModal()">Close</button>
            </div>
        </div>
    `;

    modal.onclick = closeFeatureModal;
    document.body.appendChild(modal);
}

function closeFeatureModal() {
    const modal = document.getElementById('feature-modal');
    if (modal) {
        modal.style.opacity = '0';
        setTimeout(() => modal.remove(), 300);
    }
}

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const mainToggle = document.querySelector('.sidebar-toggle-main');

    // Toggle sidebar visibility
    if (sidebar) {
        sidebar.classList.toggle('hidden');
    }

    // Toggle main content button visibility
    if (mainToggle) {
        if (sidebar && sidebar.classList.contains('hidden')) {
            mainToggle.classList.remove('hidden');
        } else {
            mainToggle.classList.add('hidden');
        }
    }
}

// API & Model Settings
function toggleSettingsModal() {
    const modal = document.getElementById('settings-modal');
    if (!modal) return;
    modal.classList.toggle('hidden');

    // Load current values into inputs
    if (!modal.classList.contains('hidden')) {
        document.getElementById('custom-api-key').value = localStorage.getItem('custom_api_key') || '';
        document.getElementById('model-select').value = localStorage.getItem('preferred_model') || 'gemini-2.0-flash-lite';
    }
}

function saveSettings() {
    const key = document.getElementById('custom-api-key').value.trim();
    const model = document.getElementById('model-select').value;

    localStorage.setItem('custom_api_key', key);
    localStorage.setItem('preferred_model', model);

    console.log("[DEBUG] Saved to localStorage - Key:", key ? "YES" : "NO", "Model:", model);

    showAppNotification(key ? "Settings saved! Using custom key." : "Settings saved! Using server key.");
    toggleSettingsModal();
}

function loadSettings() {
    const savedModel = localStorage.getItem('preferred_model');
    const modelSelect = document.getElementById('model-select');
    if (savedModel && modelSelect) {
        modelSelect.value = savedModel;
    }
}
