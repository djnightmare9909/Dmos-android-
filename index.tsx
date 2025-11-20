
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
  pinnedChatsList,
  recentChatsList,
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

// ... [handleFormSubmit code - updated for robust tool handling] ...
async function handleFormSubmit(e: Event) {
  e.preventDefault();
  if (isSending()) return;
  setSending(true);

  const userInput = chatInput.value.trim();
  if (!userInput) {
    setSending(false);
    return;
  }
  
  // Basic client-side commands
  if (userInput.toLowerCase().startsWith('/roll') || userInput.toLowerCase().startsWith('roll')) {
      const { success, resultText } = rollDice(userInput);
      if (success) {
          const msg: Message = { sender: 'system', text: resultText };
          const currentSession = getCurrentChat();
          if (currentSession) {
              currentSession.messages.push(msg);
              saveChatHistoryToDB();
          }
          appendMessage(msg);
          chatInput.value = '';
          setSending(false);
          return;
      }
  }
  
  if (userInput.toLowerCase() === '/help' || userInput.toLowerCase() === 'help') {
      openModal(helpModal);
      chatInput.value = '';
      setSending(false);
      return;
  }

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
          let result = await geminiChat.sendMessageStream({ message: userInput });
          let responseText = '';
          
          // The Execution Loop: Run until a final response is generated.
          while (true) {
              let toolCalls: any[] = [];
              let firstChunk = true;

              // 1. Process the Stream to find Tool Calls or Final Text
              for await (const chunk of result) {
                  if (firstChunk) {
                      modelMsgEl.classList.remove('loading');
                      modelMsgEl.innerHTML = '';
                      firstChunk = false;
                  }
                  
                  // Collect all tool calls found in this stream chunk
                  // @ts-ignore - functionCalls exists on the chunk in the new SDK
                  if (chunk.functionCalls && chunk.functionCalls.length > 0) {
                      // @ts-ignore
                      toolCalls.push(...chunk.functionCalls);
                  }
                  
                  // Display text chunk by chunk
                  if (chunk.text) {
                      responseText += chunk.text;
                      modelMsgEl.innerHTML = responseText.replace(/\[COMBAT_STATUS:.*?\]/g, '').trim();
                      chatContainer.scrollTop = chatContainer.scrollHeight;
                  }
              }
              
              // 2. Determine Next Action
              if (toolCalls.length > 0) {
                  modelMsgEl.textContent = "Consulting Native Bridge...";
                  const toolResponses: { functionResponse: { name: string; response: any } }[] = [];

                  for (const call of toolCalls) {
                      let callResult: any = {};

                      if (call.name === 'get_device_location') {
                          try {
                              const loc = await DMAgentTools.getCurrentLocation();
                              callResult = { coordinates: loc.latitude + ',' + loc.longitude };
                          } catch (err) {
                              callResult = { error: "Location services denied or unavailable." };
                          }
                      } else if (call.name === 'get_time_context') {
                          try {
                              const time = await DMAgentTools.getCurrentTime();
                              callResult = { time: time.localTime + ' ' + time.timezone };
                          } catch (err) {
                              callResult = { error: "Time data unavailable." };
                          }
                      } else {
                          // Safety case for unknown tools
                          callResult = { error: `Unknown tool: ${call.name}` };
                      }

                      toolResponses.push({
                          functionResponse: {
                              name: call.name,
                              response: callResult
                          }
                      });
                  }
                  
                  // 3. Send Tool Responses back to the Model (re-enter the loop)
                  // @ts-ignore - sendMessageStream accepts parts for tool responses
                  result = await geminiChat.sendMessageStream({ parts: toolResponses });
                  responseText = ''; // Reset for the final text output
                  
              } else {
                  // 4. Final Text Response received - Exit Loop
                  break;
              }
          }
           
           // 5. Final Message Processing
           const combatStatusRegex = /\[COMBAT_STATUS:\s*({.*?})\]/;
           const match = responseText.match(combatStatusRegex);
           if (match && match[1]) {
                try {
                    const combatData = JSON.parse(match[1]);
                    updateCombatTracker(combatData.enemies);
                } catch (jsonError) {
                    console.error("Failed to parse combat status JSON:", jsonError);
                    combatTracker.classList.add('hidden');
                }
           } else {
               combatTracker.classList.add('hidden');
           }

           const finalMessageText = responseText.replace(combatStatusRegex, '').trim();
           modelMsgEl.innerHTML = finalMessageText;
           currentSession.messages.push({ sender: 'model', text: finalMessageText });
           saveChatHistoryToDB();
           
           // Chronicler trigger
           const lowerCaseInputForTurn = userInput.toLowerCase();
           const isWorldTurn = lowerCaseInputForTurn.includes(' rest') || lowerCaseInputForTurn.includes('long rest') || lowerCaseInputForTurn.includes('sleep') || lowerCaseInputForTurn.includes('wait');
           if (isWorldTurn && getChroniclerChat()) {
               runChroniclerTurn(currentSession).catch(console.error);
           }

      } catch (error) {
          modelMsgContainer.remove();
          appendMessage({ sender: 'error', text: 'AI Error. Check connection or API Key.' });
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
    
    pinnedChatsList.addEventListener('click', (e) => {
        const li = (e.target as HTMLElement).closest('li');
        if (li) loadChat(li.dataset.id!);
    });
    recentChatsList.addEventListener('click', (e) => {
        const li = (e.target as HTMLElement).closest('li');
        if (li) loadChat(li.dataset.id!);
    });
    
    exportAllBtn.addEventListener('click', exportAllChats);
    importAllBtn.addEventListener('click', () => importAllFileInput.click());
    importAllFileInput.addEventListener('change', handleImportAll);
    
    // Context Manager
    const contextToggleBtn = document.getElementById('context-toggle-btn');
    if(contextToggleBtn) contextToggleBtn.addEventListener('click', () => {
        contextManager.classList.toggle('expanded');
    });
    contextForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (contextInput.value.trim()) {
            addUserContext(contextInput.value.trim());
            contextInput.value = '';
        }
    });
    contextList.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest('.delete-context-btn');
        if (btn) {
             const index = parseInt((btn as HTMLElement).dataset.index!, 10);
             deleteUserContext(index);
        }
    });

    // Logbook
    logbookBtn.addEventListener('click', () => openModal(logbookModal));
    closeLogbookBtn.addEventListener('click', () => closeModal(logbookModal));
    logbookNav.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest('.logbook-nav-btn');
        if (btn) {
            document.querySelectorAll('.logbook-nav-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const tabId = (btn as HTMLElement).dataset.tab;
            logbookPanes.forEach(pane => {
                pane.classList.remove('active');
                if (pane.id === `${tabId}-content`) pane.classList.add('active');
            });
        }
    });
    updateSheetBtn.addEventListener('click', () => updateLogbookData('sheet'));
    updateInventoryBtn.addEventListener('click', () => updateLogbookData('inventory'));
    updateQuestsBtn.addEventListener('click', () => updateLogbookData('quests'));
    updateNpcsBtn.addEventListener('click', () => updateLogbookData('npcs'));
    updateAchievementsBtn.addEventListener('click', () => updateLogbookData('achievements'));
    generateImageBtn.addEventListener('click', generateCharacterImage);

    refreshInventoryBtn.addEventListener('click', () => fetchAndRenderInventoryPopup());
    closeInventoryBtn.addEventListener('click', () => inventoryPopup.classList.remove('visible'));
    inventoryBtn.addEventListener('click', () => {
         inventoryPopup.classList.toggle('visible');
         if (inventoryPopup.classList.contains('visible')) fetchAndRenderInventoryPopup();
    });
    
    inventoryPopupContent.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest('.use-item-btn');
        if (btn) {
            const itemName = (btn as HTMLElement).dataset.itemName;
            chatInput.value = `I use ${itemName}`;
            inventoryPopup.classList.remove('visible');
            chatInput.focus();
        }
    });

    // Modals
    helpBtn.addEventListener('click', () => openModal(helpModal));
    closeHelpBtn.addEventListener('click', () => closeModal(helpModal));
    dndHelpBtn.addEventListener('click', () => openModal(dndHelpModal));
    closeDndHelpBtn.addEventListener('click', () => closeModal(dndHelpModal));
    closeRenameBtn.addEventListener('click', closeRenameModal);
    closeDeleteConfirmBtn.addEventListener('click', closeDeleteConfirmModal);
    cancelDeleteBtn.addEventListener('click', closeDeleteConfirmModal);
    confirmDeleteBtn.addEventListener('click', deleteChat);
    renameForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newName = renameInput.value.trim();
        if (newName && chatIdToRename) {
            const session = getChatHistory().find(s => s.id === chatIdToRename);
            if (session) {
                session.title = newName;
                saveChatHistoryToDB();
                renderChatHistory();
                closeRenameModal();
            }
        }
    });

    // Dice
    diceRollerBtn.addEventListener('click', () => openModal(diceModal));
    closeDiceBtn.addEventListener('click', () => closeModal(diceModal));
    clearResultsBtn.addEventListener('click', clearResultsResults => clearDiceResults());
    diceGrid.addEventListener('click', (e) => {
        const dieItem = (e.target as HTMLElement).closest('.die-item');
        if (dieItem && (e.target as HTMLElement).closest('.die-visual')) {
             handleDieRoll(dieItem as HTMLElement);
        }
    });
    diceGrid.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest('.quantity-btn');
        if (btn) {
             const input = btn.parentElement?.querySelector('input');
             if (input) {
                 let val = parseInt(input.value, 10);
                 if (btn.classList.contains('minus')) val = Math.max(1, val - 1);
                 if (btn.classList.contains('plus')) val = Math.min(99, val + 1);
                 input.value = val.toString();
             }
        }
    });

    // Settings
    fontSizeControls.addEventListener('click', (e) => {
        const btn = (e.target as HTMLElement).closest('button');
        if (btn) {
            const size = btn.dataset.size as any;
            const current = getUISettings();
            setUISettings({ ...current, fontSize: size });
            applyUISettings();
            dbSet('dm-os-ui-settings', getUISettings());
        }
    });
    enterToSendToggle.addEventListener('change', (e) => {
        const current = getUISettings();
        setUISettings({ ...current, enterToSend: (e.target as HTMLInputElement).checked });
        dbSet('dm-os-ui-settings', getUISettings());
    });
    experimentalUploadToggle.addEventListener('change', (e) => {
        const current = getUISettings();
        setUISettings({ ...current, experimentalUploadLimit: (e.target as HTMLInputElement).checked });
        dbSet('dm-os-ui-settings', getUISettings());
    });
    modelSelect.addEventListener('change', (e) => {
        const current = getUISettings();
        setUISettings({ ...current, activeModel: (e.target as HTMLSelectElement).value });
        dbSet('dm-os-ui-settings', getUISettings());
    });
    changeUiBtn.addEventListener('click', () => openModal(themeModal));
    closeThemeBtn.addEventListener('click', () => closeModal(themeModal));
    themeGrid.addEventListener('click', (e) => {
        const card = (e.target as HTMLElement).closest('.theme-card');
        if (card) {
            const themeId = (card as HTMLElement).dataset.theme;
            if (themeId) {
                applyTheme(themeId);
                closeModal(themeModal);
            }
        }
    });
    
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && getUISettings().enterToSend) {
            e.preventDefault();
            handleFormSubmit(e);
        }
    });
    
    chatOptionsMenu.addEventListener('click', (e) => {
        const li = (e.target as HTMLElement).closest('li');
        if (!li) return;
        const action = li.dataset.action;
        const sessionId = chatOptionsMenu.dataset.sessionId;
        if (!sessionId) return;
        
        if (action === 'pin') togglePinChat(sessionId);
        if (action === 'rename') openRenameModal(sessionId);
        if (action === 'export') exportChatToLocal(sessionId);
        if (action === 'delete') openDeleteConfirmModal(sessionId);
        
        closeChatOptionsMenu();
    });
    
    document.addEventListener('click', (e) => {
        if (chatOptionsMenu.style.display === 'block' && !(e.target as HTMLElement).closest('.options-btn')) {
             closeChatOptionsMenu();
        }
    });
    
    const combatToggle = document.getElementById('combat-tracker-toggle');
    if (combatToggle) combatToggle.addEventListener('click', () => {
        combatTracker.classList.toggle('expanded');
    });
    
    closeWelcomeBtn.addEventListener('click', () => closeModal(welcomeModal));
    
    fileUploadBtn.addEventListener('click', () => fileUploadInput.click());
    fileUploadInput.addEventListener('change', handleFileUpload);
}

async function handleFileUpload(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    
    const file = input.files[0];
    const currentSession = getCurrentChat();
    if (!currentSession) return;
    
    // Basic limit check (can be overridden by settings)
    const limit = getUISettings().experimentalUploadLimit ? 75 * 1024 * 1024 : 50 * 1024 * 1024;
    if (file.size > limit) {
        alert(`File is too large. Limit is ${limit / (1024*1024)}MB.`);
        input.value = '';
        return;
    }

    const loadingMsg = appendFileProcessingMessage(file.name);
    
    try {
        const base64Data = await fileToBase64(file);
        
        // Add context to user context array for persistence
        // In a real app, we'd upload this to the File API or cache it.
        // For this local-first version, we will treat it as a large text injection if possible, or just inform the model.
        // IMPORTANT: The Gemini API (via GoogleGenAI) supports inline data.
        // We will inject this into the NEXT message sent by the user or strictly as a system context update.
        
        // However, `chat.sendMessage` doesn't persist the file for *future* turns unless it's in history.
        // We'll add a specialized message to the history.
        
        const mimeType = file.type || 'application/octet-stream';
        const fileMsg: Message = {
            sender: 'user',
            text: `[User uploaded file: ${file.name}]`,
            hidden: false
        };
        currentSession.messages.push(fileMsg);
        // We don't strictly "send" it yet until the user types, OR we can send a "I uploaded this" prompt.
        // Let's trigger a turn.
        
        loadingMsg.remove();
        
        // Construct a complex message
        // Note: createNewChatInstance re-builds history. We need to ensure the file data is available.
        // Since we rebuild history from `session.messages`, we can't easily store the heavy Base64 there without bloating DB.
        // Strategy: We send it immediately as a single turn to "ingest" it.
        
        const geminiChat = getGeminiChat();
        if (geminiChat) {
            const modelMsgContainer = appendMessage({ sender: 'model', text: '' });
            const modelMsgEl = modelMsgContainer.querySelector('.message') as HTMLElement;
            modelMsgEl.classList.add('loading'); modelMsgEl.textContent = 'Analyzing file...';
            
            const result = await geminiChat.sendMessageStream({
                message: [
                    { text: `I am uploading a file: ${file.name}. Please analyze it and use it as context for our adventure.` },
                    { inlineData: { mimeType: mimeType, data: base64Data } }
                ]
            });
            
            let responseText = '';
            for await (const chunk of result) {
                 responseText += chunk.text || '';
                 modelMsgEl.textContent = responseText;
            }
            modelMsgEl.classList.remove('loading');
            currentSession.messages.push({ sender: 'model', text: responseText });
            saveChatHistoryToDB();
        }

    } catch (e) {
        console.error(e);
        loadingMsg.classList.remove('loading');
        loadingMsg.classList.add('error');
        loadingMsg.textContent = 'Failed to upload/process file.';
    } finally {
        input.value = '';
    }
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
