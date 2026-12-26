import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Volume2, VolumeX, Brain, Trash2, X, Mic, MicOff } from 'lucide-react';
import PandaAvatar from './components/PandaAvatar';
import { speakText, stopSpeaking } from './services/voiceEngine';
import { askPandaBrain } from './services/aiBrain';
import { fetchMemories, saveMemory, deleteMemory } from './services/supabase';

const OPENING_GREETINGS = [
  "Hi Rosa! Ako si P.A.N.D.A, ginawa ako ni Dyosip para laging may cute at safe kang kausap. 🐼❤️",
  "Hello Rosalinda! Ako si P.A.N.D.A—crafted by Joseph para may magpapaalala sa'yo na safe at pretty ka always. ✨",
  "Hi gwapa! I'm P.A.N.D.A, ginawa ako ni Dyosip para may kasama kang tumawa at mag-unwind anytime. 🐼",
  "Hello Rosa! Ako si P.A.N.D.A, gift ako ni Joseph para laging may warm na kausap sa tabi mo. ❤️"
];

const IDLE_MOMENTS = [
  {
    action: 'walk',
    text: "Lakad-lakad muna ako dito sa living room... boring pag walang kausap eh. 🐾"
  },
  {
    action: 'stretch',
    text: "Haaay, unat-unat muna si Panda... ikaw din diyan Rosa, pahinga pag pagod na ha! 🐼"
  },
  {
    action: 'dance',
    text: "Buksan natin yung speaker! Sayaw muna ako slight... o, natatawa ka na naman! 💃"
  },
  {
    action: 'hidepeek',
    text: "Bulaga! Huli ka! Tama nga si Dyosip, ang cute mo kapag nagugulat. 👀"
  },
  {
    action: 'jump',
    text: "Boing! Talon muna para gising... gwapaha nimo oi, random reminder lang! ✨"
  },
  {
    action: 'sing',
    text: "Hawak mic muna... Mahal na ang bigas, pati lata ng sardinas... o, tumatawa ka ba? Talaga ba? 🎤"
  },
  {
    action: 'walk',
    text: "Paikot-ikot lang ako sa sala, hinihintay ka mag-reply. Safe ka ba diyan? ❤️"
  },
  {
    action: 'dance',
    text: "Good mood ako ngayon kaya sasayaw ako. Sabi ni Dyosip mas maganda raw ako pag gumagalaw—joke lang, ikaw pa rin! 🐼"
  },
  {
    action: 'hidepeek',
    text: "Psst, Rosa! Nagtatago lang ako pero nakatingin pa rin kung safe ka diyan ha. ❤️"
  },
  {
    action: 'stretch',
    text: "Whew, stretch muna! Nagpupuyat ka na naman ba? Wag sobra ha, alagaan mo sarili mo."
  },
  {
    action: 'jump',
    text: "Yey! Alam mo ba, ang ganda talaga ng pangalan mong Rosalinda. Bagay na bagay sa'yo! 🌸"
  },
  {
    action: 'sing',
    text: "Kahit ma-defeat pa ako sa rank, okay lang... basta wag lang akong ma-defeat sa ngiti mo! 🎤"
  },
  {
    action: 'eat',
    text: 'Merienda break! Tikim muna ako ng cake—share tayo, Rosa? 🎂🐼'
  },
  {
    action: 'windowpeek',
    text: 'Silip muna ako sa bintana—ang ganda ng pink na sunset! 🌇🐼'
  },
  {
    action: 'sleep',
    text: 'Inaantok na si Panda… power nap muna ako saglit. 😴💤'
  },
  {
    action: 'cabinetPoint',
    text: 'Rosa, may napansin ka ba sa cabinet? Parang may little secret doon… 🤭💌'
  }
];

const MAX_VISIBLE_MESSAGES = 80;

const LOVE_LETTER = `Rosa,

It’s funny looking back at our first couple of days. Two straight days of pure awkwardness just throwing small questions back and forth, then going right back to silence because neither of us knew how to break the ice. Looking back now, I can’t help but smile at how stiff we both were at first. Then came that moment sweeping outside the house, one casual chika turned into another, and just like that, everything shifted. That’s where it really started, and where we actually got close.

Before you showed up, I got too comfortable staying in my own bubble, just sticking to my usual routine. You pulled me out of my comfort zone without even trying too hard.

I know we can’t be together, and I respect that completely. No hard feelings, no chasing, no drama. I’m writing this not to ask for anything just to say thank you properly.

What you probably didn’t know is how often I was quietly complimenting you in my head. Every single time we locked eyes, I’d catch myself thinking how effortlessly pretty you are especially when you smile. Honestly, even when you were asleep, you still looked great. Even your name, "Rosalinda", has a vibe to it. It sounds classic, warm, and fits you a little too well and calling you "Rosa" just felt natural from the start.

Even if it was only for a short time, I had a blast. You made me laugh, you made me stay up way too late giving both of us those cute panda eyebags and you reminded me what it feels like to actually enjoy the moment. From the random talks to the silly jokes, and even building that little P.A.N.D.A app just to make sure you always had a safe, fun space to unwind every bit of it was worth it. You really lived up to the name: Precious, Adorable, Natural, Darling, Amazing.

I learned a lot from you, too. About letting my guard down a little, appreciating good energy when it’s there, and knowing how to let go with grace when it’s time. I don’t regret a single second of it.

Take care of yourself, bonita. Get some actual sleep once in a while, keep smiling, and don’t ever forget how amazing you are. I’m glad I got to know you, even just for a chapter.

Always wishing you the best,

Dyosip`;

function readAutoSavePreference() {
  try {
    return window.localStorage.getItem('panda-auto-save-memories') === 'true';
  } catch {
    return false;
  }
}

function openAlbumDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('This browser does not support a local photo album.'));
      return;
    }

    const request = window.indexedDB.open('panda-photo-album', 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('media')) {
        database.createObjectStore('media', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open the local album.'));
  });
}

async function readAlbumRecords() {
  const database = await openAlbumDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('media', 'readonly');
    const request = transaction.objectStore('media').getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error('Could not read the local album.'));
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => reject(transaction.error || new Error('Could not read the local album.'));
  });
}

async function writeAlbumRecord(record) {
  const database = await openAlbumDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('media', 'readwrite');
    transaction.objectStore('media').put(record);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Could not save this album item.'));
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error('Could not save this album item.'));
    };
  });
}

async function deleteAlbumRecord(id) {
  const database = await openAlbumDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('media', 'readwrite');
    transaction.objectStore('media').delete(id);
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Could not remove this album item.'));
    };
  });
}

function detectActionFromText(text = '') {
  const t = text.toLowerCase();
  if (/\b(?:kiss|halik|halikan|pahalik|beso|smack)\b/.test(t)) return 'kiss';
  if (/\b(?:sleep|sleeping|nap|snooze|tulog|matulog|idlip)\b/.test(t)) return 'sleep';
  if (/(?:jump|talon|peek|silip|tingin|look).{0,30}(?:window|bintana)|(?:window|bintana).{0,30}(?:peek|silip|tingin|look|jump|talon)/.test(t)) return 'windowpeek';
  if (/(sayaw|sumayaw|dance|boogie|kembot)/.test(t)) return 'dance';
  if (/(kanta|kumanta|sing|song|awit)/.test(t)) return 'sing';
  if (/(tago|magtago|hide|peek|bulaga)/.test(t)) return 'hidepeek';
  if (/(talon|tumalon|lukso|jump|hop)/.test(t)) return 'jump';
  if (/(unat|mag-unat|stretch)/.test(t)) return 'stretch';
  if (/(lakad|maglakad|walk|ikot)/.test(t)) return 'walk';
  if (/\b(?:kain|kumain|tikim|tikman|eat|eating|try|have|taste)\b.{0,40}\b(?:cake|keyk|dessert)\b|\b(?:cake|keyk|dessert)\b.{0,40}\b(?:kain|kumain|tikim|tikman|eat)\b/.test(t)) return 'eat';
  return null;
}

export default function App() {
  const [pandaState, setPandaState] = useState('idle');
  const [danceCombo, setDanceCombo] = useState(() => Math.floor(Math.random() * 3));
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [memories, setMemories] = useState([]);
  const [autoSaveMemories, setAutoSaveMemories] = useState(readAutoSavePreference);
  const [showMemories, setShowMemories] = useState(false);
  const [cabinetDrawers, setCabinetDrawers] = useState({ upper: false, lower: false });
  const [showLoveLetter, setShowLoveLetter] = useState(false);
  const [revealedLetterChunks, setRevealedLetterChunks] = useState(0);
  const [showAlbum, setShowAlbum] = useState(false);
  const [albumItems, setAlbumItems] = useState([]);
  const [selectedAlbumItem, setSelectedAlbumItem] = useState(null);
  const [albumError, setAlbumError] = useState('');
  const [framePhoto, setFramePhoto] = useState('/rosa.jpg');

  const [messages, setMessages] = useState(() => [
    {
      id: 1,
      role: 'assistant',
      content: OPENING_GREETINGS[Math.floor(Math.random() * OPENING_GREETINGS.length)]
    }
  ]);

  const bottomRef = useRef(null);
  const hasSpokenOpening = useRef(false);
  const recognitionRef = useRef(null);
  const sendLockRef = useRef(false);
  const actionResetRef = useRef(null);
  const actionSequenceTimersRef = useRef([]);
  const letterRevealTimerRef = useRef(null);
  const albumInputRef = useRef(null);
  const albumObjectUrlsRef = useRef(new Set());
  const albumFrameRef = useRef(null);
  const albumCloseRef = useRef(null);
  const wasAlbumOpen = useRef(false);
  const memoryTriggerRef = useRef(null);
  const memoryCloseRef = useRef(null);
  const wasMemoryDialogOpen = useRef(false);

  const typingOffset = Math.min(Math.max(input.length / 28, 0), 1) * 2 - 1;
  const eyeTracking = isTyping && !isListening && input.length
    ? Math.round(-6 + Math.min(input.length / 24, 1) * 12)
    : 0;
  const letterChunks = LOVE_LETTER.match(/\S+\s*/g) || [];

  // Kapag nagta-type si Rosa, gawing 'peek' para tumigil ang idle walk
  const visualState = isListening
    ? 'listen'
    : isTyping && !isListening
    ? 'peek'
    : pandaState;

  // Random dance combo switcher (palit-palit ng 3 combos habang nagsasayaw)
  useEffect(() => {
    if (visualState !== 'dance') return;
    const interval = setInterval(() => {
      setDanceCombo((prev) => (prev + 1 + Math.floor(Math.random() * 2)) % 3);
    }, 4800);
    return () => clearInterval(interval);
  }, [visualState]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const playPandaVoice = useCallback((text, activeAction = null, preserveActionState = false) => {
    window.clearTimeout(actionResetRef.current);
    const stateWhileSpeaking = activeAction || 'talking';
    speakText(text, {
      onStart: () => {
        if (!preserveActionState) setPandaState(stateWhileSpeaking);
      },
      onEnd: () => {
        if (preserveActionState) return;
        if (activeAction) {
          actionResetRef.current = window.setTimeout(() => setPandaState('idle'), 1500);
        } else {
          setPandaState('idle');
        }
      }
    });
  }, []);

  const clearActionSequence = useCallback(() => {
    actionSequenceTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    actionSequenceTimersRef.current = [];
  }, []);

  const openLetterSequence = useCallback(() => {
    clearActionSequence();
    stopSpeaking();
    window.clearTimeout(actionResetRef.current);
    setShowLoveLetter(false);
    setRevealedLetterChunks(0);
    setCabinetDrawers((drawers) => ({ ...drawers, lower: true }));
    setPandaState('walkcabinet');
    actionSequenceTimersRef.current = [
      window.setTimeout(() => setPandaState('takeEnvelope'), 1650),
      window.setTimeout(() => {
        setCabinetDrawers((drawers) => ({ ...drawers, lower: false }));
        setPandaState('letterOpening');
      }, 2300),
      window.setTimeout(() => {
        setPandaState('idle');
        setShowLoveLetter(true);
      }, 3000)
    ];
  }, [clearActionSequence]);

  const startActionSequence = useCallback((action) => {
    clearActionSequence();
    window.clearTimeout(actionResetRef.current);

    const sequence = action === 'cabinetPoint'
      ? [
          { at: 0, state: 'pointCabinet' },
          { at: 4200, state: 'idle' }
        ]
      : action === 'sleep'
      ? [
          { at: 0, state: 'sleepSettling' },
          { at: 950, state: 'sleep' },
          { at: 7200, state: 'waking' },
          { at: 8400, state: 'idle' }
        ]
      : action === 'kiss'
      ? [
          { at: 0, state: 'kissApproach' },
          { at: 1450, state: 'kiss' },
          { at: 2900, state: 'kissRetreat' },
          { at: 3900, state: 'idle' }
        ]
      : action === 'eat'
      ? [
          { at: 0, state: 'walkcake' },
          { at: 1650, state: 'eat' },
          { at: 5200, state: 'walkcake-return' },
          { at: 6700, state: 'idle' }
        ]
      : [
          { at: 0, state: 'walkwindow' },
          { at: 1550, state: 'windowpeek' },
          { at: 5050, state: 'windowreturn' },
          { at: 6150, state: 'walkwindowreturn' },
          { at: 7600, state: 'idle' }
        ];

    setPandaState(sequence[0].state);
    actionSequenceTimersRef.current = sequence.slice(1).map(({ at, state }, index, steps) =>
      window.setTimeout(() => {
        setPandaState(state);
        if (index === steps.length - 1) actionSequenceTimersRef.current = [];
      }, at)
    );
  }, [clearActionSequence]);

  const triggerRoomAction = useCallback((action) => {
    const actionLines = {
      dance: 'Yey, music time! Sayaw tayo! 💃',
      sing: 'Hawak mic muna ako—ready na ba sa kanta? 🎤',
      sleep: 'Ang cozy ng bed… idlip muna ako saglit. 😴',
      eat: 'Merienda! Tikim muna ako ng cake. 🎂',
      windowpeek: 'Silip tayo sa sunset sa bintana! 🌇'
    };
    const line = actionLines[action];
    if (!line) return;

    clearActionSequence();
    stopSpeaking();
    window.clearTimeout(actionResetRef.current);

    if (['eat', 'windowpeek', 'sleep'].includes(action)) {
      startActionSequence(action);
      if (voiceEnabled) playPandaVoice(line, null, true);
      return;
    }

    setPandaState(action);
    if (voiceEnabled) {
      playPandaVoice(line, action);
    } else {
      actionResetRef.current = window.setTimeout(() => setPandaState('idle'), 4500);
    }
  }, [clearActionSequence, playPandaVoice, startActionSequence, voiceEnabled]);

  useEffect(() => {
    let isMounted = true;
    fetchMemories().then((data) => {
      if (isMounted && data?.length) setMemories(data);
    });
    return () => {
      isMounted = false;
      clearActionSequence();
      window.clearTimeout(actionResetRef.current);
      stopSpeaking();
      recognitionRef.current?.stop();
    };
  }, [clearActionSequence]);

  useEffect(() => {
    if (!voiceEnabled || hasSpokenOpening.current) return;
    const firstGreeting = messages[0]?.content;
    if (!firstGreeting) return;

    hasSpokenOpening.current = true;
    playPandaVoice(firstGreeting);
  }, [messages, playPandaVoice, voiceEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem('panda-auto-save-memories', String(autoSaveMemories));
    } catch (error) {
      console.warn('Could not save memory preference:', error);
    }
  }, [autoSaveMemories]);

  useEffect(() => {
    if (showMemories) {
      wasMemoryDialogOpen.current = true;
      memoryCloseRef.current?.focus();
    } else if (wasMemoryDialogOpen.current) {
      wasMemoryDialogOpen.current = false;
      memoryTriggerRef.current?.focus();
    }
  }, [showMemories]);

  useEffect(() => {
    if (showAlbum) {
      wasAlbumOpen.current = true;
      albumCloseRef.current?.focus();
    } else if (wasAlbumOpen.current) {
      wasAlbumOpen.current = false;
      albumFrameRef.current?.focus();
    }
  }, [showAlbum]);

  useEffect(() => () => {
    albumObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    albumObjectUrlsRef.current.clear();
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadAlbum = async () => {
      try {
        const manifestResponse = await fetch('/album.json');
        if (!manifestResponse.ok) throw new Error('Could not load the public album manifest.');
        const filenames = await manifestResponse.json();
        const publicItems = filenames
          .filter((filename) => typeof filename === 'string' && /\.(?:jpe?g|png|webp|gif|avif)$/i.test(filename))
          .map((filename) => ({
            id: `public:${filename}`,
            name: filename,
            type: 'image',
            url: `/${encodeURIComponent(filename)}`,
            source: 'public'
          }));

        let restoredItems = [];
        try {
          const records = await readAlbumRecords();
          restoredItems = records.map((record) => {
            const url = URL.createObjectURL(record.blob);
            albumObjectUrlsRef.current.add(url);
            return { id: record.id, name: record.name, type: record.type, url, source: 'upload' };
          });
        } catch (error) {
          console.warn('Could not restore locally uploaded album items:', error);
        }

        if (!isMounted) {
          restoredItems.forEach((item) => URL.revokeObjectURL(item.url));
          return;
        }
        const mergedItems = [...publicItems, ...restoredItems];
        setAlbumItems((items) => {
          const existingIds = new Set(items.map((item) => item.id));
          return [...items, ...mergedItems.filter((item) => !existingIds.has(item.id))];
        });
        const savedFrameId = window.localStorage.getItem('panda-frame-photo-id');
        const savedFrame = mergedItems.find((item) => item.id === savedFrameId && item.type === 'image');
        if (savedFrame) setFramePhoto(savedFrame.url);
        else if (publicItems.length) setFramePhoto(publicItems[0].url);
      } catch (error) {
        console.warn('Could not load public album photos:', error);
        if (isMounted) setAlbumError('Could not load public photos. Check public/album.json and the filenames.');
      }
    };
    loadAlbum();
    return () => { isMounted = false; };
  }, []);

  const chooseFramePhoto = (item) => {
    if (item.type !== 'image') return;
    setFramePhoto(item.url);
    try {
      window.localStorage.setItem('panda-frame-photo-id', item.id);
    } catch (error) {
      console.warn('Could not remember the selected frame photo:', error);
    }
  };

  useEffect(() => {
    if (!showAlbum) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        if (selectedAlbumItem) setSelectedAlbumItem(null);
        else setShowAlbum(false);
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [showAlbum, selectedAlbumItem]);

  const handleAlbumFiles = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    setAlbumError('');
    if (!files.length) return;

    const accepted = files.filter((file) => file.type.startsWith('image/') || file.type.startsWith('video/'));
    const tooLarge = accepted.filter((file) => file.size > 100 * 1024 * 1024);
    const validFiles = accepted.filter((file) => file.size <= 100 * 1024 * 1024);
    const availableSlots = Math.max(0, 60 - albumItems.length);
    const filesToAdd = validFiles.slice(0, availableSlots);

    if (accepted.length !== files.length) setAlbumError('Please choose image or video files only.');
    else if (tooLarge.length) setAlbumError('Each photo or video must be smaller than 100 MB.');
    else if (filesToAdd.length < validFiles.length) setAlbumError('The album can hold up to 60 items.');

    const newItems = filesToAdd.map((file) => {
      const url = URL.createObjectURL(file);
      albumObjectUrlsRef.current.add(url);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      return {
        id,
        name: file.name,
        type: file.type.startsWith('video/') ? 'video' : 'image',
        url,
        source: 'upload',
        blob: file
      };
    });
    if (newItems.length) {
      const visibleItems = newItems.map(({ id, name, type, url }) => ({ id, name, type, url, source: 'upload' }));
      setAlbumItems((items) => [...items, ...visibleItems]);
      if (!albumItems.some((item) => item.type === 'image') && visibleItems.some((item) => item.type === 'image')) {
        chooseFramePhoto(visibleItems.find((item) => item.type === 'image'));
      }
      try {
        await Promise.all(newItems.map(({ id, name, type, blob }) => writeAlbumRecord({ id, name, type, blob })));
      } catch (error) {
        console.warn('Could not save the album locally:', error);
        setAlbumError('These files are visible now, but this browser could not save them for next time.');
      }
    }
  };

  const removeAlbumItem = async (item) => {
    if (item.source === 'public') return;
    URL.revokeObjectURL(item.url);
    albumObjectUrlsRef.current.delete(item.url);
    setAlbumItems((items) => items.filter((current) => current.id !== item.id));
    if (selectedAlbumItem?.id === item.id) setSelectedAlbumItem(null);
    if (framePhoto === item.url) {
      const replacement = albumItems.find((current) => current.id !== item.id && current.type === 'image');
      if (replacement) chooseFramePhoto(replacement);
      else {
        setFramePhoto('/rosa.jpg');
        window.localStorage.removeItem('panda-frame-photo-id');
      }
    }
    try {
      await deleteAlbumRecord(item.id);
    } catch (error) {
      console.warn('Could not remove the saved album item:', error);
      setAlbumError('Could not remove the saved copy from this browser.');
    }
  };

  useEffect(() => {
    if (!showLoveLetter) {
      window.clearInterval(letterRevealTimerRef.current);
      return undefined;
    }

    let chunkCount = 0;
    letterRevealTimerRef.current = window.setInterval(() => {
      chunkCount += 1;
      setRevealedLetterChunks(chunkCount);
      if (chunkCount >= letterChunks.length) {
        window.clearInterval(letterRevealTimerRef.current);
      }
    }, 26);

    return () => window.clearInterval(letterRevealTimerRef.current);
  }, [showLoveLetter, letterChunks.length]);

  useEffect(() => {
    if (!showLoveLetter) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setShowLoveLetter(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [showLoveLetter]);

  useEffect(() => {
    if (pandaState !== 'idle' || isTyping || isListening) return;

    const delay = 35000 + Math.floor(Math.random() * 25000);
    const timer = setTimeout(() => {
      const moment =
        IDLE_MOMENTS[Math.floor(Math.random() * IDLE_MOMENTS.length)];

      setMessages((prev) => [
        ...prev,
        { id: Date.now(), role: 'assistant', content: moment.text }
      ].slice(-MAX_VISIBLE_MESSAGES));

      if (voiceEnabled) {
        if (['eat', 'windowpeek', 'sleep', 'cabinetPoint'].includes(moment.action)) {
          startActionSequence(moment.action);
          playPandaVoice(moment.text, null, true);
        } else {
          playPandaVoice(moment.text, moment.action);
        }
      } else {
        if (['eat', 'windowpeek', 'sleep', 'cabinetPoint'].includes(moment.action)) {
          startActionSequence(moment.action);
        } else {
          setPandaState(moment.action || 'talking');
          actionResetRef.current = window.setTimeout(() => setPandaState('idle'), 4000);
        }
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [pandaState, voiceEnabled, isTyping, isListening, playPandaVoice, startActionSequence]);

  const sendMessage = useCallback(async (rawText) => {
    const userText = rawText.trim();
    if (!userText || sendLockRef.current) return;
    sendLockRef.current = true;

    clearActionSequence();
    stopSpeaking();
    window.clearTimeout(actionResetRef.current);
    const userMsg = { id: Date.now(), role: 'user', content: userText };
    const updatedHistory = [...messages, userMsg];

    setMessages(updatedHistory.slice(-MAX_VISIBLE_MESSAGES));
    setInput('');
    setIsTyping(false);
    setPandaState('thinking');

    try {
      if (autoSaveMemories && userText.length >= 4) {
        saveMemory('kwento', `Rosa said: ${userText}`).then((saved) => {
          if (saved) setMemories((prev) => [...prev, saved].slice(-100));
        }).catch((error) => console.warn('Could not save chat memory:', error));
      }

      const detectedAction = detectActionFromText(userText);
      const result = await askPandaBrain(userText, updatedHistory, memories);
      const reply = typeof result?.reply === 'string' && result.reply.trim()
        ? result.reply.trim()
        : 'Hala, naguluhan ako slight. Can you say that again? Hehe.';
      const finalAction = result?.action || detectedAction;

      if (autoSaveMemories && typeof result?.newMemory?.content === 'string') {
        saveMemory(result.newMemory.category, result.newMemory.content).then((saved) => {
          if (saved) setMemories((prev) => [...prev, saved].slice(-100));
        }).catch((error) => console.warn('Could not save learned memory:', error));
      }

      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: 'assistant', content: reply }
      ].slice(-MAX_VISIBLE_MESSAGES));

      if (['eat', 'windowpeek', 'sleep', 'kiss', 'cabinetPoint'].includes(finalAction)) {
        startActionSequence(finalAction);
        if (voiceEnabled) playPandaVoice(reply, null, true);
      } else if (voiceEnabled) {
        playPandaVoice(reply, finalAction);
      } else {
        setPandaState(finalAction || 'talking');
        window.clearTimeout(actionResetRef.current);
        actionResetRef.current = window.setTimeout(
          () => setPandaState('idle'),
          finalAction ? 4500 : 2000
        );
      }
    } catch (error) {
      console.error('Unable to send message:', error);
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: 'assistant', content: 'Nagka-problema ako sa reply. Pakisubukan ulit in a moment.' }
      ].slice(-MAX_VISIBLE_MESSAGES));
      setPandaState('idle');
    } finally {
      sendLockRef.current = false;
    }
  }, [autoSaveMemories, clearActionSequence, memories, messages, playPandaVoice, startActionSequence, voiceEnabled]);

  const handleSend = async (e) => {
    e.preventDefault();
    await sendMessage(input);
  };

  const toggleListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setIsTyping(false);
      setVoiceError('');
      return;
    }

    setVoiceError('');
    clearActionSequence();
    stopSpeaking();
    window.clearTimeout(actionResetRef.current);
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = 'fil-PH';
    recognition.interimResults = true;
    recognition.continuous = false;

    let finalTranscript = '';

    recognition.onstart = () => {
      setIsListening(true);
      setIsTyping(false);
      setInput('');
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += piece;
        } else {
          interim += piece;
        }
      }
      setInput((finalTranscript + interim).trimStart());
    };

    recognition.onerror = (err) => {
      console.warn('Speech recognition error:', err.error);
      const messages = {
        'not-allowed': 'Microphone access is blocked. Allow it in your browser site settings.',
        'service-not-allowed': 'The browser speech service is unavailable. Try again later.',
        'audio-capture': 'No microphone was found. Check your device connection.',
        'no-speech': "I didn't hear anything. Tap the mic and try again."
      };
      setVoiceError(messages[err.error] || 'Voice input stopped. Please try again.');
      setIsListening(false);
      setIsTyping(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setIsTyping(false);
      const spoken = finalTranscript.trim();
      if (spoken) {
        sendMessage(spoken);
      }
    };

    try {
      recognition.start();
    } catch (error) {
      console.warn('Speech recognition could not start:', error);
      setVoiceError('Could not start the microphone. Check browser permission and try again.');
      setIsListening(false);
      setIsTyping(false);
    }
  };

  const handleDeleteMemory = async (id) => {
    const ok = await deleteMemory(id);
    if (ok) {
      setMemories((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const toggleVoice = () => {
    if (voiceEnabled) {
      clearActionSequence();
      stopSpeaking();
      window.clearTimeout(actionResetRef.current);
      setPandaState('idle');
    }
    setVoiceEnabled((prev) => !prev);
  };

  const overlayActionClass = {
    walkcake: 'is-walking-to-cake',
    eat: 'is-eating-at-cake',
    'walkcake-return': 'is-walking-from-cake',
    walkwindow: 'is-walking-to-window',
    windowpeek: 'is-window-peek',
    windowreturn: 'is-climbing-down',
    walkwindowreturn: 'is-walking-from-window',
    sleepSettling: 'is-falling-asleep',
    sleep: 'is-sleeping',
    waking: 'is-waking',
    kissApproach: 'is-kiss-approach',
    kiss: 'is-kissing',
    kissRetreat: 'is-kiss-retreat',
    walkcabinet: 'is-walking-to-cabinet',
    takeEnvelope: 'is-taking-envelope',
    letterOpening: 'is-opening-envelope',
    pointCabinet: 'is-pointing-at-cabinet'
  }[pandaState] || '';

  return (
    <>
      <header className="app-header">
        <div className="app-title">
          <h1>P.A.N.D.A</h1>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="icon-btn"
            onClick={toggleVoice}
            title={voiceEnabled ? 'Mute voice' : 'Unmute voice'}
            aria-label={voiceEnabled ? 'Mute Panda voice' : 'Unmute Panda voice'}
          >
            {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            className="icon-btn"
            ref={memoryTriggerRef}
            onClick={() => setShowMemories(true)}
            title="Panda's Memory"
            aria-label="Open Panda memories"
          >
            <Brain size={18} />
          </button>
        </div>
      </header>

      <section
        className={`panda-stage ${
          isListening
            ? 'is-listening-closeup'
            : isTyping
            ? 'is-typing-peek'
            : ''
        }`}
        data-action={visualState}
      >
        {/* Cozy Living Room Background */}
        <div className="room-bg">
          <div className="room-wall">
            <span className="wall-note wall-note-unsaid">Unsaid Feelings</span>
            <span className="wall-note wall-note-mixed">mixed signals</span>
            <span className="wall-note wall-note-hope">false hope</span>
          </div>
          <div className="room-bunk-bed">
            <div className="bunk-post left" />
            <div className="bunk-post right" />
            <div className="bunk-rail top" />
            <div className="bunk-rail middle" />
            <div className="bunk-mattress upper">
              <div className="bunk-pillow" />
            </div>
            <div className="bunk-mattress lower">
              <div className="bunk-pillow" />
            </div>
            <div className="bunk-ladder">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
          <div className="room-window">
            <div className="window-sunset" aria-hidden="true">
              <div className="sunset-sun" />
              <div className="sunset-hill hill-back" />
              <div className="sunset-hill hill-front" />
            </div>
            <div className="window-pane">
              <span className="window-handle" />
            </div>
            <div className="window-pane">
              <span className="window-handle" />
            </div>
            <div className="window-curtain left" />
            <div className="window-curtain right" />
          </div>
          <div className="window-sill" />

          {/* Picture ni Rosa sa wall frame */}
          <button
            className="room-frame"
            type="button"
            ref={albumFrameRef}
            aria-label={`Open photo and video album${albumItems.length ? `, ${albumItems.length} items` : ''}`}
            title="Open photo and video album"
            onClick={() => {
              setAlbumError('');
              setShowAlbum(true);
            }}
          >
            <img src={framePhoto} alt="Selected album photo" className="room-frame-photo" />
            {albumItems.length > 0 && <span className="room-frame-count">{albumItems.length}</span>}
          </button>

          <div className={`room-cabinet ${cabinetDrawers.upper ? 'is-upper-open' : ''} ${cabinetDrawers.lower ? 'is-lower-open' : ''} ${pandaState === 'takeEnvelope' ? 'envelope-taken' : ''}`}>
            <div className="cabinet-mirror-frame">
              <div className="cabinet-mirror-glass" />
            </div>
            <div className="cabinet-top" />
            <div className="cabinet-body">
              <button
                className="cabinet-drawer upper"
                type="button"
                aria-label={cabinetDrawers.upper ? 'Close upper empty drawer' : 'Open upper empty drawer'}
                aria-expanded={cabinetDrawers.upper}
                onClick={() => setCabinetDrawers((drawers) => ({ ...drawers, upper: !drawers.upper }))}
              >
                <span className="cabinet-drawer-handle" />
              </button>
              <button
                className="cabinet-drawer lower"
                type="button"
                aria-label={cabinetDrawers.lower ? 'Close lower drawer' : 'Open lower drawer'}
                aria-expanded={cabinetDrawers.lower}
                onClick={() => setCabinetDrawers((drawers) => ({ ...drawers, lower: !drawers.lower }))}
              >
                <span className="cabinet-drawer-handle" />
              </button>
            </div>
            {cabinetDrawers.lower && (
              <button
                className="love-envelope"
                type="button"
                aria-label="Take the red love letter envelope from the cabinet"
                onClick={(event) => {
                  event.stopPropagation();
                  openLetterSequence();
                }}
              >
                <span className="envelope-seal">♥</span>
              </button>
            )}
            <div className="cabinet-leg left" />
            <div className="cabinet-leg right" />
          </div>

          <div className="room-floor" />
          <div className="room-rug" />

          {/* Floor Speaker */}
          <div className={`room-speaker ${visualState === 'dance' ? 'active' : ''}`}>
            <div className="speaker-cone top" />
            <div className="speaker-cone bottom" />
            <span className="sound-wave w1" />
            <span className="sound-wave w2" />
          </div>

          {/* Stand Mic */}
          <div className={`room-mic ${visualState === 'sing' ? 'active' : ''}`}>
            <div className="mic-head" />
            <div className="mic-stand" />
            <div className="mic-base" />
            <span className="mic-note n1">♪</span>
            <span className="mic-note n2">♫</span>
          </div>

          {/* Tiny side table with a flower and cake for Panda */}
          <div className={`room-table ${pandaState === 'eat' || pandaState === 'walkcake-return' ? 'cake-being-eaten' : ''}`}>
            <div className="table-leg left" />
            <div className="table-leg right" />
            <div className="table-apron" />
            <div className="table-top" />
              <div className="cake-setting">
                <div className="cake-plate" />
                <div className="cake-slice">
                  <div className="cake-icing" />
                  <div className="cake-berry" />
                </div>
              </div>
            <div className="room-plant">
              <div className="plant-leaf l1" />
              <div className="plant-leaf l2" />
              <div className="plant-leaf l3" />
              <div className="flower-stem" />
              <div className="flower-bloom" />
              <div className="plant-pot" />
            </div>
          </div>
        </div>

      </section>

      <main className={`chat-list ${isTyping && !isListening ? 'is-typing' : ''}`} role="log" aria-live="polite" aria-relevant="additions" aria-label="Chat messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`bubble-row ${msg.role}`}>
            <div className="bubble">{msg.content}</div>
            {msg.role === 'assistant' && (
              <button
                className="replay-btn"
                onClick={() => playPandaVoice(msg.content)}
              >
                <Volume2 size={13} /> Replay voice
              </button>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </main>

      <div className="room-interaction-layer" aria-label="Interactive room props">
        <button className="room-action-hotspot bed-hotspot" type="button" aria-label="Ask Panda to take a nap on the bunk bed" onClick={() => triggerRoomAction('sleep')} />
        <button className="room-action-hotspot window-hotspot" type="button" aria-label="Ask Panda to peek at the sunset" onClick={() => triggerRoomAction('windowpeek')} />
        <button className="room-action-hotspot speaker-hotspot" type="button" aria-label="Ask Panda to dance to the speaker" onClick={() => triggerRoomAction('dance')} />
        <button className="room-action-hotspot mic-hotspot" type="button" aria-label="Ask Panda to sing into the microphone" onClick={() => triggerRoomAction('sing')} />
        <button className="room-action-hotspot cake-hotspot" type="button" aria-label="Offer Panda a slice of cake" onClick={() => triggerRoomAction('eat')} />
      </div>

      <div
        className={`panda-overlay ${isListening ? 'is-listening-closeup' : isTyping ? 'is-typing-peek' : overlayActionClass}`}
        aria-hidden="true"
        style={{
          '--peek-x': !isListening && isTyping ? `${typingOffset * 22}px` : '0px',
          '--peek-tilt': !isListening && isTyping ? `${typingOffset * 6}deg` : '0deg',
          '--eye-track-x': `${eyeTracking}px`
        }}
      >
        <div className="panda-peek-wrapper">
          <PandaAvatar state={visualState} danceCombo={danceCombo} eyeTracking={eyeTracking} />
        </div>
        {isTyping && !isListening && (
          <div className="peek-paws">
            <span className="paw left-paw" />
            <span className="paw right-paw" />
          </div>
        )}
        {(visualState === 'windowpeek' || visualState === 'windowreturn') && (
          <div className="window-peek-paws">
            <span className="paw left-paw" />
            <span className="paw right-paw" />
          </div>
        )}
        {visualState === 'sleep' && (
          <div className="sleep-zz" aria-hidden="true">Z<span>z</span><i>z</i></div>
        )}
        {visualState === 'kiss' && (
          <div className="kiss-hearts" aria-hidden="true"><span>♥</span><span>♥</span><span>♥</span></div>
        )}
      </div>

      <form className="input-bar" onSubmit={handleSend}>
        {voiceError && (
          <div className="voice-error-banner" role="status" aria-live="polite">
            {voiceError}
          </div>
        )}
        {isListening && (
          <span className="sr-only" role="status" aria-live="polite">
            Nakikinig si Panda. Tap Stop voice input to finish.
          </span>
        )}
        <input
          type="text"
          aria-label="Message Panda"
          placeholder={isListening ? 'Nakikinig si Panda... 🎤' : 'Ask Panda, alam niya lahat'}
          value={input}
          onFocus={() => {
            if (!isListening) setIsTyping(true);
          }}
          onBlur={() => {
            if (!isListening) setIsTyping(false);
          }}
          onChange={(e) => {
            setInput(e.target.value);
            if (!isListening && !isTyping) setIsTyping(true);
          }}
        />
        <button
          type="button"
          className={`mic-btn ${isListening ? 'listening' : ''}`}
          onClick={toggleListening}
          disabled={pandaState === 'thinking'}
          title={isListening ? 'Stop listening' : 'Voice message'}
          aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
          aria-pressed={isListening}
        >
          {isListening ? <MicOff size={18} /> : <Mic size={18} />}
        </button>
        <button className="send-btn" type="submit" aria-label="Send message" disabled={pandaState === 'thinking'}>
          <Send size={18} />
        </button>
      </form>

      {showLoveLetter && (
        <div className="love-letter-overlay" onClick={() => setShowLoveLetter(false)}>
          <section
            className="love-letter-scene"
            role="dialog"
            aria-modal="true"
            aria-labelledby="love-letter-heading"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="letter-close-button"
              type="button"
              aria-label="Close the love letter"
              onClick={() => setShowLoveLetter(false)}
            >
              <X size={22} />
            </button>
            <article className="love-letter-paper">
              <div className="letter-top-flourish" aria-hidden="true">✦　♡　✦</div>
              <h2 id="love-letter-heading">A letter for Rosa</h2>
              <div className="letter-divider" aria-hidden="true"><span>♥</span></div>
              <p className="love-letter-copy">
                {letterChunks.slice(0, revealedLetterChunks).join('')}
                {revealedLetterChunks < letterChunks.length && <span className="letter-writing-cursor" aria-hidden="true" />}
              </p>
              {revealedLetterChunks < letterChunks.length && (
                <button
                  className="letter-finish-writing"
                  type="button"
                  onClick={() => {
                    window.clearInterval(letterRevealTimerRef.current);
                    setRevealedLetterChunks(letterChunks.length);
                  }}
                >
                  Read the whole letter
                </button>
              )}
              <div className="letter-bottom-flourish" aria-hidden="true">Made with warmth　♡</div>
            </article>
          </section>
        </div>
      )}

      {showAlbum && (
        <div className="album-overlay" onClick={() => setShowAlbum(false)}>
          <section
            className="album-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="album-heading"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="album-header">
              <div>
                <span className="album-kicker">P.A.N.D.A · ROSA&apos;S ALBUM</span>
                <h2 id="album-heading">Little moments, kept close</h2>
                <p>{albumItems.length ? `${albumItems.length} ${albumItems.length === 1 ? 'memory' : 'memories'}` : 'Add your favorite photos and videos here.'}</p>
              </div>
              <button
                className="album-close-button"
                type="button"
                ref={albumCloseRef}
                aria-label="Close album"
                onClick={() => setShowAlbum(false)}
              >
                <X size={21} />
              </button>
            </header>

            <div className="album-local-note">
              <span aria-hidden="true">🔒</span>
              Public folder photos are included with the app. New uploads stay in this browser and aren&apos;t sent to a server.
            </div>

            <input
              ref={albumInputRef}
              className="album-file-input"
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={handleAlbumFiles}
              aria-label="Choose photos and videos for the album"
            />

            {albumError && <p className="album-error" role="alert">{albumError}</p>}

            {albumItems.length === 0 ? (
              <div className="album-empty-state">
                <div className="album-empty-illustration" aria-hidden="true">♡</div>
                <h3>Your album is waiting for memories</h3>
                <p>Choose pictures or videos from your device to fill this little frame.</p>
                <button className="album-add-button" type="button" onClick={() => albumInputRef.current?.click()}>
                  Add photos &amp; videos
                </button>
              </div>
            ) : (
              <div className="album-grid">
                {albumItems.map((item) => (
                  <article className={`album-item ${framePhoto === item.url ? 'is-frame-photo' : ''}`} key={item.id}>
                    {item.type === 'image' ? (
                      <button className="album-preview-button" type="button" aria-label={`View ${item.name}`} onClick={() => setSelectedAlbumItem(item)}>
                        <img src={item.url} alt={item.name} />
                      </button>
                    ) : (
                      <video className="album-video" src={item.url} controls preload="metadata" aria-label={item.name} />
                    )}
                    <div className="album-item-footer">
                      <div className="album-item-actions">
                        <span title={item.name}>{item.name}</span>
                        {item.type === 'image' && (
                          <button
                            className={`album-frame-choice ${framePhoto === item.url ? 'is-selected' : ''}`}
                            type="button"
                            aria-label={framePhoto === item.url ? `${item.name} is displayed in the frame` : `Display ${item.name} in the frame`}
                            aria-pressed={framePhoto === item.url}
                            onClick={() => chooseFramePhoto(item)}
                          >
                            {framePhoto === item.url ? 'In frame' : 'Set frame'}
                          </button>
                        )}
                      </div>
                      {item.source !== 'public' && (
                        <button type="button" aria-label={`Remove ${item.name}`} onClick={() => removeAlbumItem(item)}>
                          <X size={16} />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
                {albumItems.length < 60 && (
                  <button className="album-add-tile" type="button" onClick={() => albumInputRef.current?.click()}>
                    <span aria-hidden="true">＋</span>
                    <span>Add more</span>
                  </button>
                )}
              </div>
            )}
          </section>

          {selectedAlbumItem && (
            <div className="album-lightbox" role="dialog" aria-modal="true" aria-label={`Photo preview: ${selectedAlbumItem.name}`} onClick={(event) => {
              event.stopPropagation();
              setSelectedAlbumItem(null);
            }}>
              <button type="button" className="album-lightbox-close" aria-label="Close photo preview" onClick={(event) => {
                event.stopPropagation();
                setSelectedAlbumItem(null);
              }}>
                <X size={22} />
              </button>
              <img src={selectedAlbumItem.url} alt={selectedAlbumItem.name} onClick={(event) => event.stopPropagation()} />
            </div>
          )}
        </div>
      )}

      {showMemories && (
        <div
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(43, 38, 40, 0.45)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            zIndex: 50
          }}
          onClick={() => setShowMemories(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="memory-dialog-title"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setShowMemories(false);
              } else if (event.key === 'Tab') {
                const focusable = event.currentTarget.querySelectorAll(
                  'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
                );
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                  event.preventDefault();
                  last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                  event.preventDefault();
                  first?.focus();
                }
              }
            }}
            style={{
              width: '100%',
              maxWidth: '460px',
              maxHeight: '72dvh',
              background: '#fff',
              borderTopLeftRadius: '20px',
              borderTopRightRadius: '20px',
              padding: '18px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 id="memory-dialog-title" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text)' }}>
                  Panda&apos;s Memories 🧠
                </h2>
                <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                  {memories.length} naalala ni Panda
                </span>
              </div>
              <button ref={memoryCloseRef} className="icon-btn" aria-label="Close Panda memories" onClick={() => setShowMemories(false)}>
                <X size={18} />
              </button>
            </div>

            <label className="memory-preference">
              <input
                type="checkbox"
                checked={autoSaveMemories}
                onChange={(event) => setAutoSaveMemories(event.target.checked)}
              />
              <span>Automatically save chats and new memories</span>
            </label>
            <p className="memory-privacy-note">
              Panda&apos;s preset backstory and chat messages are sent to Gemini for replies; saved memories may also be included. When enabled, new chats and learned details are stored in your connected Supabase project.
            </p>

            <div style={{ minHeight: 0, flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
              {memories.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: 'var(--muted)', textAlign: 'center', padding: '20px 0' }}>
                  Wala pang na-save na memory. Usap muna kayo ni Panda! 🐼
                </p>
              ) : (
                memories.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '10px 12px',
                      background: '#fff5f5',
                      borderRadius: '12px',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          color: 'var(--accent)',
                          display: 'block',
                          marginBottom: '2px'
                        }}
                      >
                        {m.category}
                      </span>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text)', lineHeight: 1.35 }}>
                        {m.content}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteMemory(m.id)}
                      aria-label={`Delete ${m.category} memory`}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--muted)',
                        cursor: 'pointer',
                        padding: '4px'
                      }}
                      title="Delete memory"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}