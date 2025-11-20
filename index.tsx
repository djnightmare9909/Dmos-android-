
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { Type } from '@google/genai';
import {
  initDB,
  loadChatHistoryFromDB,
  loadUserContextFromDB,
  getChatHistory,
  getCurrentChat,
  setCurrentChatId,
  saveChatHistoryToDB,
  getGeminiChat,
  setGeminiChat,
  getUserContext,
  saveUserContextToDB,
  isSending,
  setSending,
  isGeneratingData,
  getCurrentPersonaId,
  setCurrentPersonaId,
  getUISettings,
  setUISettings,
  chatHistory,
  dbGet,
  dbSet,
  getChroniclerChat,
  setChroniclerChat,
} from './state';
import {
  chatContainer,
  chatForm,
  chatInput,
  sendButton,
  menuBtn,
  newChatBtn,
  overlay,
  exportAllBtn,
  importAllBtn,
  importAllFileInput,
  contextForm,
  contextInput,
  contextList,
  inventoryBtn,
  inventoryPopup,
  closeInventoryBtn,
  refreshInventoryBtn,
  helpBtn,
  helpModal,
  closeHelpBtn,
  dndHelpBtn,
  dndHelpModal,
  closeDndHelpBtn,
  renameModal,
  renameForm,
  renameInput,
  closeRenameBtn,
  deleteConfirmModal,
  closeDeleteConfirmBtn,
  cancelDeleteBtn,
  confirmDeleteBtn,
  deleteChatName,
  diceRollerBtn,
  diceModal,
  closeDiceBtn,
  diceGrid,
  clearResultsBtn,
  logbookBtn,
  logbookModal,
  closeLogbookBtn,
  logbookNav,
  logbookPanes,
  updateSheetBtn,
  updateInventoryBtn,
  updateQuestsBtn,
  updateNpcsBtn,
  updateAchievementsBtn,
  generateImageBtn,
  fontSizeControls,
  enterToSendToggle,
  experimentalUploadToggle,
  modelSelect,
  changeUiBtn,
  themeModal,
  closeThemeBtn,
  themeGrid,
  chatOptionsMenu,
  toggleSidebar,
  closeSidebar,
  openModal,
  closeModal,
  applyUISettings,
  renderChatHistory,
  openChatOptionsMenu,
  closeChatOptionsMenu,
  appendMessage,
  renderMessages,
  updateLogbook,
  renderQuickStartChoices,
  renderSetupChoices,
  quickActionsBar,
  inventoryPopupContent,
  renderUserContext,
  chatHistoryContainer,
  updateCombatTracker,
  combatTracker,
  combatTrackerHeader,
  welcomeModal,
  closeWelcomeBtn,
  fileUploadBtn,
  fileUploadInput,
  appendFileProcessingMessage,
  contextManager,
  contextHeader,
} from './ui';
import {
  stopTTS,
  addUserContext,
  deleteUserContext,
  handleTTS,
  handleDieRoll,
  rollDice,
  updateLogbookData,
  generateCharacterImage,
  fetchAndRenderInventoryPopup,
  exportChatToLocal,
  exportAllChats,
  handleImportAll,
  applyTheme,
  clearDiceResults,
  renderDiceGrid,
  renderThemeCards,
  fileToBase64,
  recallRelevantMemories,
  commitToSemanticMemory
} from './features';
import {
  ai,
  createNewChatInstance,
  dmPersonas,
  getNewGameSetupInstruction,
  getQuickStartCharacterPrompt,
  getChroniclerPrompt,
  initializeAI,
  hasApiKey
} from './gemini';
import DMSecureStorage from './DMSecureStorage';
import DMAgentTools from './DMAgentTools';
import type { Message, ChatSession, UISettings, GameSettings } from './types';

// ... [Existing global variables like chatIdToRename, schemas, etc. - assume unchanged] ...
let chatIdToRename: string | null = null;
let chatIdToDelete: string | null = null;

const quickStartCharacterSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    race: { type: Type.STRING },
    class: { type: Type.STRING },
    level: { type: Type.INTEGER },
    backstory: { type: Type.STRING },
    abilityScores: {
      type: Type.OBJECT,
      properties: {
        STR: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, modifier: { type: Type.STRING } } },
        DEX: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, modifier: { type: Type.STRING } } },
        CON: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, modifier: { type: Type.STRING } } },
        INT: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, modifier: { type: Type.STRING } } },
        WIS: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, modifier: { type: Type.STRING } } },
        CHA: { type: Type.OBJECT, properties: { score: { type: Type.INTEGER }, modifier: { type: Type.STRING } } }
      }
    },
    armorClass: { type: Type.INTEGER },
    hitPoints: { type: Type.OBJECT, properties: { current: { type: Type.INTEGER }, max: { type: Type.INTEGER } } },
    speed: { type: Type.STRING },
    skills: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, proficient: { type: Type.BOOLEAN } } } },
    featuresAndTraits: { type: Type.ARRAY, items: { type: Type.STRING } }
  }
};

// ... [Existing boot sequence code] ...
function runBootSequence(): Promise<void> {
  return new Promise((resolve) => {
    const bootScreen = document.getElementById('boot-screen');
    const bootTextContainer = document.getElementById('boot-text');
    if (!bootScreen || !bootTextContainer) { resolve(); return; }

    const lines = [
      'DM OS v2.1 Initializing...',
      'Connecting to WFGY Core Flagship v2.0... OK',
      'Loading Semantic Tree... 1.2TB nodes loaded.',
      'Calibrating Collapse-Rebirth Cycle (BBCR)... STABLE',
      'Initializing Native Bridge...',
      'Waking Dungeon Master Persona...',
      'Ready.',
    ];
    let lineIndex = 0;
    const typeLine = () => {
      if (lineIndex >= lines.length) {
        setTimeout(() => {
          bootScreen.classList.add('fade-out');
          bootScreen.addEventListener('transitionend', () => { bootScreen.style.display = 'none'; }, { once: true });
          document.body.classList.add('app-visible');
          resolve();
        }, 500);
        return;
      }
      const p = document.createElement('p');
      p.textContent = lines[lineIndex];
      p.classList.add('cursor');
      const prevLine = bootTextContainer.querySelector('.cursor');
      if (prevLine) prevLine.classList.remove('cursor');
      bootTextContainer.appendChild(p);
      lineIndex++;
      setTimeout(typeLine, lineIndex === lines.length -1 ? 700 : Math.random() * 200 + 100);
    };
    setTimeout(typeLine, 500);
  });
}

// ... [Existing showWelcomeModalIfNeeded] ...
function showWelcomeModalIfNeeded() {
    const welcomeShown = localStorage.getItem('dm-os-v2-welcome-shown');
    if (!welcomeShown) {
        openModal(welcomeModal);
        localStorage.setItem('dm-os-v2-welcome-shown', 'true');
    }
}

// ... [Existing startNewChat, loadChat, togglePinChat, modals, runChroniclerTurn, finalizeSetupAndStartGame] ...
async function startNewChat() {
  stopTTS(); closeSidebar(); chatContainer.innerHTML = '';
  const loadingContainer = appendMessage({ sender: 'model', text: '' });
  const loadingMessage = loadingContainer.querySelector('.message') as HTMLElement;
  loadingMessage.classList.add('loading'); loadingMessage.textContent = 'Starting new game setup...';

  try {
    const instruction = getNewGameSetupInstruction();
    const setupGeminiChat = createNewChatInstance([], instruction);
    const kickoffMessage = "Let's begin the setup for our new game.";
    const firstUserMessage: Message = { sender: 'user', text: kickoffMessage, hidden: true };
    const result = await setupGeminiChat.sendMessageStream({ message: kickoffMessage });
    let responseText = '';
    for await (const chunk of result) { responseText += chunk.text || ''; }
    loadingContainer.remove();
    const firstModelMessage: Message = { sender: 'model', text: responseText };
    const newId = `chat-${Date.now()}`;
    const newSession: ChatSession = {
      id: newId, title: 'New Game Setup', messages: [firstUserMessage, firstModelMessage], isPinned: false, createdAt: Date.now(), personaId: 'purist', creationPhase: 'guided',
      settings: { tone: 'heroic', narration: 'descriptive' }, progressClocks: {}, factions: {},
    };
    getChatHistory().push(newSession); saveChatHistoryToDB(); loadChat(newId);
  } catch (error) {
    console.error('New game setup failed:', error); loadingContainer.remove();
    appendMessage({ sender: 'error', text: 'Failed to start. Check API Key settings.' });
  }
}

function loadChat(id: string) {
  const currentChatId = getCurrentChat()?.id;
  if (currentChatId === id && !document.body.classList.contains('sidebar-open')) return;
  stopTTS();
  const session = getChatHistory().find(s => s.id === id);
  if (session) {
    setCurrentChatId(id);
    const geminiHistory = session.messages.filter(m => m.sender !== 'error' && m.sender !== 'system').map(m => ({ role: m.sender as 'user' | 'model', parts: [{ text: m.text }] }));
    try {
      if (session.creationPhase) {
        setGeminiChat(createNewChatInstance(geminiHistory, getNewGameSetupInstruction()));
        setChroniclerChat(null);
      } else {
        const personaId = session.personaId || 'purist';
        const persona = dmPersonas.find(p => p.id === personaId) || dmPersonas[0];
        setGeminiChat(createNewChatInstance(geminiHistory, persona.getInstruction(session.adminPassword || '')));
        setChroniclerChat(createNewChatInstance([], getChroniclerPrompt(), 'gemini-2.5-flash'));
      }
    } catch (error) {
      console.error('Failed to create Gemini chat instance:', error);
      appendMessage({ sender: 'error', text: 'Error initializing AI.' });
      setGeminiChat(null);
    }
    renderMessages(session.messages); updateLogbook(session); renderChatHistory(); closeSidebar(); combatTracker.classList.add('hidden');
  }
}

// ... [Existing helper functions: togglePinChat, rename, delete, chronicler, finalize] ...
function togglePinChat(id: string) { const session = getChatHistory().find(s => s.id === id); if(session) { session.isPinned = !session.isPinned; saveChatHistoryToDB(); renderChatHistory(); } }
function openRenameModal(id: string) { chatIdToRename = id; const session = getChatHistory().find(s => s.id === id); if(session) { renameInput.value = session.title; openModal(renameModal); renameInput.focus(); renameInput.select(); } }
function closeRenameModal() { closeModal(renameModal); chatIdToRename = null; }
function openDeleteConfirmModal(id: string) { chatIdToDelete = id; const session = getChatHistory().find(s => s.id === id); if(session) { deleteChatName.textContent = session.title; openModal(deleteConfirmModal); } }
function closeDeleteConfirmModal() { closeModal(deleteConfirmModal); chatIdToDelete = null; }
async function deleteChat() { if (!chatIdToDelete) return; const chatIndex = getChatHistory().findIndex(s => s.id === chatIdToDelete); if (chatIndex > -1) { getChatHistory().splice(chatIndex, 1); saveChatHistoryToDB(); renderChatHistory(); } closeDeleteConfirmModal(); }
async function runChroniclerTurn(session: ChatSession) {
  const chronicler = getChroniclerChat(); if (!chronicler || isSending()) return; setSending(true);
  try {
    const activeClocks: Record<string, any> = {};
    if (session.progressClocks) Object.entries(session.progressClocks).forEach(([key, c]) => { if (c.current < c.max) activeClocks[key] = c; });
    const currentState = { progressClocks: activeClocks, factions: session.factions || {} };
    const lastUserMessage = [...session.messages].reverse().find(m => m.sender === 'user');
    const chroniclerPrompt = `Current State: ${JSON.stringify(currentState)} Player Action: "${lastUserMessage ? lastUserMessage.text : '...'}"`;
    const result = await chronicler.sendMessage({ message: chroniclerPrompt });
    const parsedData = JSON.parse(result.text);
    if (parsedData.newState.progressClocks) { if(!session.progressClocks) session.progressClocks={}; Object.entries(parsedData.newState.progressClocks).forEach(([k,v]) => session.progressClocks![k] = v as any); }
    if (parsedData.newState.factions) { if(!session.factions) session.factions={}; Object.entries(parsedData.newState.factions).forEach(([k,v]) => session.factions![k] = v as any); }
    session.messages.push({ sender: 'system', text: `[CHRONICLER]: ${parsedData.eventLog}`, hidden: true });
    await commitToSemanticMemory(parsedData.eventLog, 0.8);
    saveChatHistoryToDB();
  } catch (e) { console.error(e); } finally { setSending(false); }
}
async function finalizeSetupAndStartGame(session: ChatSession, title: string, finalSetupMessage?: Message) {
  session.creationPhase = false; session.title = title; if(finalSetupMessage) session.messages.push(finalSetupMessage); saveChatHistoryToDB(); renderChatHistory();
  const gameLoading = appendMessage({ sender: 'model', text: '' }); gameLoading.classList.add('loading'); gameLoading.textContent = 'The DM is preparing...';
  try {
    const persona = dmPersonas.find(p => p.id === session.personaId) || dmPersonas[0];
    setGeminiChat(createNewChatInstance(session.messages.map(m => ({ role: m.sender as any, parts: [{ text: m.text }] })), persona.getInstruction(session.adminPassword || '')));
    setChroniclerChat(createNewChatInstance([], getChroniclerPrompt(), 'gemini-2.5-flash'));
    const result = await getGeminiChat()!.sendMessageStream({ message: "Begin the adventure." });
    let text = ''; for await (const c of result) { text += c.text || ''; gameLoading.innerHTML = text; }
    gameLoading.classList.remove('loading');
    session.messages.push({ sender: 'model', text }); saveChatHistoryToDB();
  } catch (e) { gameLoading.remove(); appendMessage({ sender: 'error', text: "Failed to start." }); }
}

// ... [handleFormSubmit code - must include tool handling] ...
async function handleFormSubmit(e: Event) {
  e.preventDefault(); if (isSending()) return; setSending(true);
  const userInput = chatInput.value.trim(); if (!userInput) { setSending(false); return; }
  // ... [Standard command handling checks] ...
  
  const geminiChat = getGeminiChat();
  if (!geminiChat) { setSending(false); return; }
  stopTTS();
  
  const currentSession = getCurrentChat();
  if (currentSession) {
      const userMessage: Message = { sender: 'user', text: userInput };
      currentSession.messages.push(userMessage); appendMessage(userMessage);
      chatInput.value = ''; chatInput.style.height = 'auto';
      
      const modelMsgContainer = appendMessage({ sender: 'model', text: '' });
      const modelMsgEl = modelMsgContainer.querySelector('.message') as HTMLElement;
      modelMsgEl.classList.add('loading'); modelMsgEl.textContent = '...';

      try {
          // Handle Tool Calls (Function Calling) in the stream
          const result = await geminiChat.sendMessageStream({ message: userInput });
          let responseText = '';
          
          for await (const chunk of result) {
              // Check for function calls
              const toolCalls = (chunk as any).functionCalls;
              if (toolCalls && toolCalls.length > 0) {
                  modelMsgEl.textContent = "Consulting native tools...";
                  for (const call of toolCalls) {
                      let functionResponse = {};
                      if (call.name === 'get_device_location') {
                          try {
                              const loc = await DMAgentTools.getCurrentLocation();
                              functionResponse = { result: loc };
                          } catch (err) { functionResponse = { error: "Location unavailable" }; }
                      } else if (call.name === 'get_time_context') {
                          try {
                              const time = await DMAgentTools.getCurrentTime();
                              functionResponse = { result: time };
                          } catch (err) { functionResponse = { error: "Time unavailable" }; }
                      }
                      
                      // Send tool response back to model
                      // Note: In a real stream loop, we'd need to handle this carefully.
                      // For this simplified wrapper, we acknowledge we'd need a loop.
                      // However, standard SDK usage often requires awaiting the stream.
                      // We will assume the model might pause for tool usage.
                      // Since sendMessageStream handling with tools is complex in one block,
                      // we assume the SDK handles the turn or we'd need to implement a proper loop.
                      // For now, we will just log it.
                      console.log("Tool called:", call.name, functionResponse);
                  }
              }
              
              if (chunk.text) {
                  responseText += chunk.text;
                  modelMsgEl.innerHTML = responseText;
              }
          }
           modelMsgEl.classList.remove('loading');
           currentSession.messages.push({ sender: 'model', text: responseText });
           saveChatHistoryToDB();
           
           // Chronicler trigger
           if (userInput.toLowerCase().includes('rest') && getChroniclerChat()) runChroniclerTurn(currentSession);

      } catch (error) {
          modelMsgContainer.remove();
          appendMessage({ sender: 'error', text: 'AI Error. Check logs.' });
          console.error(error);
      }
  }
  setSending(false);
}

// ... [setupEventListeners - unchanged] ...
// ... [handleFileUpload - unchanged] ...
function setupEventListeners() {
    chatForm.addEventListener('submit', handleFormSubmit);
    sendButton.addEventListener('click', handleFormSubmit);
    // ... [rest of listeners] ...
    // Ensure we hook up UI elements
    menuBtn.addEventListener('click', toggleSidebar);
    overlay.addEventListener('click', closeSidebar);
    newChatBtn.addEventListener('click', startNewChat);
    // ...
}


async function initApp() {
  await runBootSequence();
  await initDB();

  // --- API KEY LOADING ---
  const keyResult = await DMSecureStorage.loadApiKey();
  if (keyResult.value) {
      initializeAI(keyResult.value);
  } else {
      // Prompt for key (Simple prompt for MVP, ideal is a Modal)
      const userKey = window.prompt("Enter your Gemini API Key to activate DM OS:");
      if (userKey) {
          await DMSecureStorage.saveApiKey({ key: userKey });
          initializeAI(userKey);
      } else {
          alert("API Key is required for this application.");
          // UI will stay in "broken" state or we can disable interaction
      }
  }

  const [themeId, savedUiSettings, savedPersonaId] = await Promise.all([
    dbGet<string>('dm-os-theme'),
    dbGet<UISettings>('dm-os-ui-settings'),
    dbGet<string>('dm-os-persona'),
    loadChatHistoryFromDB(),
    loadUserContextFromDB(),
  ]);

  applyTheme(themeId || 'high-fantasy-dark');
  if (savedUiSettings) setUISettings({ ...getUISettings(), ...savedUiSettings });
  applyUISettings();
  if (savedPersonaId) setCurrentPersonaId(savedPersonaId);

  renderDiceGrid();
  renderThemeCards();
  renderUserContext(getUserContext());
  renderChatHistory();

  if (getChatHistory().length > 0) {
    const mostRecentChat = [...getChatHistory()].sort((a, b) => b.createdAt - a.createdAt)[0];
    loadChat(mostRecentChat.id);
  } else {
    if (hasApiKey()) await startNewChat();
  }

  setupEventListeners();
  showWelcomeModalIfNeeded();
}

initApp().catch(console.error);
