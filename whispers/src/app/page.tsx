'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Lock,
  MessageSquare,
  Users,
  Plus,
  LogOut,
  Search,
  Send,
  Smile,
  Check,
  CheckCheck,
  ShieldCheck,
  Sparkles,
  Settings,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  prepareSignalRegistration,
  uploadPreKeys,
  encryptAndSendMessage,
  decryptIncomingMessage,
  resetSignalState,
  IncomingServerMessage,
} from './lib/signal';
import './whispers.css';

const API_URL = 'https://ppz26-gr3-zima-production.up.railway.app';
const WS_URL = `${API_URL.replace(/^http/, 'ws')}/ws`;
const USERNAME_RE = /^[a-z0-9_]{3,16}$/;

const EMOJI_LIST = [
  '😀', '😂', '😅', '😍', '😎', '🤔',
  '🔥', '❤️', '👍', '🎉', '🚀', '🔒',
  '👀', '🙏', '✨', '😭', '🤝', '👏',
  '💯', '🥳', '🫡', '☕', '💻', '⚡',
];

const THEMES = [
  { id: 'ember', label: 'Bursztyn', c1: '#f97316', c2: '#b91c1c' },
  { id: 'royal', label: 'Królewski', c1: '#F5D042', c2: '#0A174E' },
  { id: 'forest', label: 'Leśny', c1: '#CED46A', c2: '#07553B' },
  { id: 'mocha', label: 'Kawowy', c1: '#F9EBDE', c2: '#815854' },
] as const;

function playNotificationSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(587.33, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Przeglądarka blokuje dźwięk przed pierwszą interakcją użytkownika
  }
}

interface Contact {
  id: string;
  username?: string;
  name: string;
  handle: string;
  initials: string;
  online: boolean;
  lastMessage: string;
  time: string;
  unread?: number;
  avatarGrad: string;
  isGroup?: boolean;
  identityKey?: string;
}

interface Message {
  id: string;
  sender: 'me' | 'other';
  text: string;
  time: string;
  status?: 'sent' | 'delivered' | 'read';
}

const DIRECT_CONTACTS: Contact[] = [
  { id: '1', name: 'Wiktor M.', handle: '@wiktor', initials: 'WM', online: true, lastMessage: 'Sprawdzimy dzisiaj testy na nowym buildzie?', time: '15:20', avatarGrad: 'avatar-grad-3' },
  { id: '2', name: 'Ewa M.', handle: '@ewa', initials: 'EM', online: true, lastMessage: 'Wrzucam poprawki do prezentacji za 10 min.', time: '17:04', unread: 2, avatarGrad: 'avatar-grad-1' },
  { id: '3', name: 'Oliwier P.', handle: '@oliwier', initials: 'OP', online: true, lastMessage: 'Endpointy /messages i /keys już stoją.', time: '16:51', avatarGrad: 'avatar-grad-2' },
  { id: '4', name: 'Samuel Z.', handle: '@samuel', initials: 'SZ', online: true, lastMessage: 'Zamykamy tablicę zadań przed poniedziałkiem.', time: '14:12', unread: 1, avatarGrad: 'avatar-grad-4' },
  { id: '5', name: 'Kacper K.', handle: '@kacper', initials: 'KK', online: true, lastMessage: 'Wszystko działa płynnie na nowej bazie.', time: '13:45', avatarGrad: 'avatar-grad-5' },
  { id: '6', name: 'Maja W.', handle: '@maja', initials: 'MW', online: false, lastMessage: 'Dzięki za pomoc z konfiguracją!', time: '12:30', avatarGrad: 'avatar-grad-6' },
  { id: '7', name: 'Tomasz R.', handle: '@tomek', initials: 'TR', online: true, lastMessage: 'Widzimy się na wykładzie o 10:00.', time: '11:05', avatarGrad: 'avatar-grad-2' },
  { id: '8', name: 'Zofia N.', handle: '@zosia', initials: 'ZN', online: false, lastMessage: 'Podesłałam notatki z ostatniego spotkania.', time: 'Wczoraj', avatarGrad: 'avatar-grad-3' },
  { id: '9', name: 'Filip G.', handle: '@filip', initials: 'FG', online: true, lastMessage: 'Daj znać jak zmergujesz brancha.', time: 'Wczoraj', avatarGrad: 'avatar-grad-4' },
  { id: '10', name: 'Natalia S.', handle: '@natalia', initials: 'NS', online: true, lastMessage: 'Cześć, masz chwilę rzucić okiem na UI?', time: 'Wczoraj', avatarGrad: 'avatar-grad-6' },
];

const INITIAL_GROUP_CONTACTS: Contact[] = [
  { id: 'g1', name: 'Projekt PPZ', handle: '5 członków', initials: 'PP', online: true, lastMessage: 'Gotowe do prezentacji w poniedziałek.', time: '17:08', unread: 1, avatarGrad: 'avatar-grad-2', isGroup: true },
];

const INITIAL_MESSAGES: Record<string, Message[]> = {
  '1': [
    { id: 'm1', sender: 'other', text: 'Hej, jak idzie integracja z nowym backendem?', time: '16:58' },
    { id: 'm2', sender: 'me', text: 'Klucze X3DH i Double Ratchet już działają end-to-end.', time: '17:00', status: 'read' },
    { id: 'm3', sender: 'other', text: 'Super, przetestujemy dzisiaj na dwóch urządzeniach.', time: '17:03' },
  ],
  '2': [
    { id: 'm6', sender: 'other', text: 'Wrzucam poprawki do prezentacji za 10 min.', time: '16:45' },
    { id: 'm7', sender: 'me', text: 'Jasne, daj znać jak będzie na dysku.', time: '16:48', status: 'delivered' },
  ],
  'g1': [
    { id: 'm9', sender: 'other', text: 'Hej wszystkim, backend i szyfrowanie są już spięte?', time: '17:01' },
    { id: 'm10', sender: 'me', text: 'Tak, wiadomości przechodzą przez bazę w pełni zaszyfrowane.', time: '17:05', status: 'read' },
    { id: 'm11', sender: 'other', text: 'Gotowe do prezentacji w poniedziałek.', time: '17:08' },
  ],
};

function DualKineticContacts({
  contacts,
  activeId,
  onSelect,
  searchQuery,
}: {
  contacts: Contact[];
  activeId: string;
  onSelect: (c: Contact) => void;
  searchQuery: string;
}) {
  const [isPaused, setIsPaused] = useState(false);
  const leftColRef = useRef<HTMLDivElement>(null);
  const rightColRef = useRef<HTMLDivElement>(null);
  const leftPos = useRef(0);
  const rightPos = useRef(0);
  const initialized = useRef(false);

  const filtered = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const leftHalf = filtered.filter((_, i) => i % 2 === 0);
  const rightHalf = filtered.filter((_, i) => i % 2 === 1);

  const isSearching = searchQuery.trim().length > 0;
  const shouldLoop = !isSearching && filtered.length >= 6;
  const leftRender = shouldLoop ? [...leftHalf, ...leftHalf, ...leftHalf] : leftHalf;
  const rightRender = shouldLoop ? [...rightHalf, ...rightHalf, ...rightHalf] : rightHalf;

  useEffect(() => {
    initialized.current = false;
  }, [contacts]);

  useEffect(() => {
    if (!shouldLoop) return;

    let animId: number;
    const speed = 0.35;

    const step = () => {
      const leftEl = leftColRef.current;
      const rightEl = rightColRef.current;

      if (leftEl && rightEl) {
        const leftSetHeight = leftEl.scrollHeight / 3;
        const rightSetHeight = rightEl.scrollHeight / 3;

        if (!initialized.current && leftSetHeight > 0) {
          leftPos.current = leftSetHeight;
          leftEl.scrollTop = leftSetHeight;
          rightPos.current = 0;
          rightEl.scrollTop = 0;
          initialized.current = true;
        }

        if (!isPaused) {
          if (leftSetHeight > 0) {
            leftPos.current -= speed;
            if (leftPos.current <= 0) leftPos.current += leftSetHeight;
            leftEl.scrollTop = leftPos.current;
          }

          if (rightSetHeight > 0) {
            rightPos.current += speed;
            if (rightPos.current >= rightSetHeight) rightPos.current -= rightSetHeight;
            rightEl.scrollTop = rightPos.current;
          }
        }
      }

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [isPaused, shouldLoop, contacts]);

  const handleManualScroll = (side: 'left' | 'right') => {
    if (!isPaused) return;
    if (side === 'left' && leftColRef.current) {
      leftPos.current = leftColRef.current.scrollTop;
    }
    if (side === 'right' && rightColRef.current) {
      rightPos.current = rightColRef.current.scrollTop;
    }
  };

  if (filtered.length === 0) {
    return (
      <div className="kinetic-empty">
        {searchQuery
          ? `Brak wyników dla "${searchQuery}"`
          : 'Brak innych kont — kliknij odśwież'}
      </div>
    );
  }

  const renderCard = (contact: Contact, idx: number, prefix: string) => {
    const isActive = contact.id === activeId;
    return (
      <button
        key={`${prefix}-${contact.id}-${idx}`}
        onClick={() => onSelect(contact)}
        className={`contact-card ${isActive ? 'contact-card--active' : ''}`}
      >
        <div className="contact-card-top">
          <div className="avatar-wrap">
            <div className={`contact-avatar ${contact.avatarGrad}`}>
              {contact.initials}
            </div>
            <span
              className={`status-dot ${
                contact.online ? 'status-dot--online' : 'status-dot--offline'
              }`}
            />
          </div>

          {contact.unread ? (
            <span className="unread-badge">{contact.unread}</span>
          ) : (
            <span className="contact-time">{contact.time}</span>
          )}
        </div>

        <p className="contact-name">{contact.name}</p>
        <p className="contact-preview">{contact.lastMessage}</p>
      </button>
    );
  };

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="kinetic-grid"
    >
      <div className="kinetic-fade-top" />
      <div className="kinetic-fade-bottom" />

      <div
        ref={leftColRef}
        onScroll={() => handleManualScroll('left')}
        className="kinetic-col"
      >
        {leftRender.map((c, idx) => renderCard(c, idx, 'L'))}
      </div>

      <div
        ref={rightColRef}
        onScroll={() => handleManualScroll('right')}
        className="kinetic-col"
      >
        {rightRender.map((c, idx) => renderCard(c, idx, 'R'))}
      </div>

      <AnimatePresence>
        {isPaused && shouldLoop && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="kinetic-pause-badge"
          >
            Zatrzymano · scrolluj swobodnie
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function WhispersApp() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({
    username: 'mikolaj',
    password: '',
    confirmPassword: '',
  });
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isRefreshingUsers, setIsRefreshingUsers] = useState(false);
  const [currentUser, setCurrentUser] = useState({ id: '', name: 'Mikołaj', handle: '@mikolaj' });

  // Stany panelu ustawień
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [manualStatus, setManualStatus] = useState<'online' | 'away' | 'offline' | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const userStatus: 'online' | 'away' | 'offline' =
    manualStatus ?? (wsConnected ? 'online' : 'offline');

  const [avatarGrad, setAvatarGrad] = useState('avatar-grad-1');
  const [accentTheme, setAccentTheme] = useState<string>('ember');

  useEffect(() => {
    const saved = localStorage.getItem('whispers_theme');
    if (saved && THEMES.some((t) => t.id === saved)) {
      setAccentTheme(saved);
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', accentTheme);
    localStorage.setItem('whispers_theme', accentTheme);
  }, [accentTheme]);

  const [fontStyle, setFontStyle] = useState('Geist Sans');
  const [flameAnim, setFlameAnim] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [navTab, setNavTab] = useState<'direct' | 'groups'>('direct');
  const [directContacts, setDirectContacts] = useState<Contact[]>(DIRECT_CONTACTS);
  const [groupContacts, setGroupContacts] = useState<Contact[]>(INITIAL_GROUP_CONTACTS);
  const [activeContact, setActiveContact] = useState<Contact>(DIRECT_CONTACTS[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [messagesByChat, setMessagesByChat] = useState<Record<string, Message[]>>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Modal tworzenia grupy (lokalnie)
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const contactsRef = useRef<Contact[]>(directContacts);
  contactsRef.current = directContacts;

  const activeContactIdRef = useRef(activeContact.id);
  activeContactIdRef.current = activeContact.id;

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const onlineUsersRef = useRef<Set<string>>(new Set());

  // Licznik nieprzeczytanych w tytule karty przeglądarki: "(2) Whispers"
  useEffect(() => {
    if (!isLoggedIn) {
      document.title = 'Whispers';
      return;
    }
    const totalUnread = directContacts.reduce((sum, c) => sum + (c.unread || 0), 0);
    document.title = totalUnread > 0 ? `(${totalUnread}) Whispers` : 'Whispers';
  }, [directContacts, isLoggedIn]);

  const handleSelectContact = (contact: Contact) => {
    setActiveContact(contact);
    if (contact.isGroup) {
      setGroupContacts((prev) =>
        prev.map((c) => (c.id === contact.id ? { ...c, unread: 0 } : c))
      );
    } else {
      setDirectContacts((prev) =>
        prev.map((c) => (c.id === contact.id ? { ...c, unread: 0 } : c))
      );
    }
  };

  const currentContacts = navTab === 'direct' ? directContacts : groupContacts;
  const currentMessages = messagesByChat[activeContact.id] || [
    {
      id: 'init-e2ee',
      sender: 'other',
      text: activeContact.isGroup
        ? `Utworzono lokalny pokój grupowy „${activeContact.name}”.`
        : `Kanał z ${activeContact.name} jest zabezpieczony szyfrowaniem E2EE.`,
      time: 'Teraz',
    },
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length, activeContact.id]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const loadUsersFromDb = async (myUserId: string, token?: string, isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshingUsers(true);
    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/users`, { headers });
      if (!res.ok) {
        if (isManualRefresh) showToast('Nie udało się odświeżyć listy kontaktów');
        return;
      }
      const dbUsers: Array<{ id: string; username: string; identityKey?: string }> = await res.json();

      const existingMap = new Map(contactsRef.current.map((c) => [c.id, c]));

      const mapped: Contact[] = dbUsers
        .filter((u) => String(u.id) !== myUserId)
        .map((u, idx) => {
          const id = u.username.toLowerCase();
          const prev = existingMap.get(id);
          return {
            id,
            username: id,
            name: u.username.charAt(0).toUpperCase() + u.username.slice(1),
            handle: `@${u.username}`,
            initials: u.username.slice(0, 2).toUpperCase(),
            online: onlineUsersRef.current.has(id),
            lastMessage: prev?.lastMessage || 'Klucz E2EE gotowy',
            time: prev?.time || 'Baza',
            unread: prev?.unread || 0,
            avatarGrad: prev?.avatarGrad || `avatar-grad-${(idx % 6) + 1}`,
            identityKey: u.identityKey,
          };
        });

      if (mapped.length > 0) {
        setDirectContacts(mapped);
        if (!isManualRefresh || !mapped.some((m) => m.id === activeContactIdRef.current)) {
          setActiveContact(mapped[0]);
        }
        if (isManualRefresh) showToast(`Odświeżono listę znajomych (${mapped.length})`);
      } else {
        setDirectContacts([]);
        showToast('Brak innych kont w bazie — zarejestruj 2. użytkownika');
      }
    } catch {
      if (isManualRefresh) showToast('Brak połączenia z backendem');
    } finally {
      if (isManualRefresh) setIsRefreshingUsers(false);
    }
  };

  // --- Odbieranie zaszyfrowanych wiadomości i statusów obecności przez WebSocket (/ws) ---
  useEffect(() => {
    if (!isLoggedIn || !authToken || currentUser.id === 'demo') return;

    let cancelled = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let decryptQueue = Promise.resolve();

    const connect = () => {
      if (cancelled) return;
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        ws?.send(JSON.stringify({ event: 'auth', data: { token: authToken } }));
      };

      ws.onmessage = (event) => {
        let packet: { event?: string; data?: any };
        try {
          packet = JSON.parse(event.data);
        } catch {
          return;
        }

        if (packet.event === 'auth' && packet.data?.ok) {
          setWsConnected(true);
          return;
        }

        if (packet.event === 'presence_snapshot' && Array.isArray(packet.data?.online)) {
          const onlineSet = new Set<string>(
            packet.data.online.map((u: string) => u.toLowerCase())
          );
          onlineUsersRef.current = onlineSet;

          setDirectContacts((prev) =>
            prev.map((c) => ({ ...c, online: onlineSet.has(c.id) }))
          );
          setActiveContact((prev) =>
            prev.isGroup ? prev : { ...prev, online: onlineSet.has(prev.id) }
          );
          return;
        }

        if (packet.event === 'presence' && typeof packet.data?.username === 'string') {
          const uname = packet.data.username.toLowerCase();
          const isOnline = Boolean(packet.data.online);

          if (isOnline) {
            onlineUsersRef.current.add(uname);
          } else {
            onlineUsersRef.current.delete(uname);
          }

          setDirectContacts((prev) =>
            prev.map((c) => (c.id === uname ? { ...c, online: isOnline } : c))
          );
          setActiveContact((prev) =>
            !prev.isGroup && prev.id === uname ? { ...prev, online: isOnline } : prev
          );
          return;
        }

        if (packet.event !== 'message' || !packet.data) return;
        const msg: IncomingServerMessage = packet.data;

        decryptQueue = decryptQueue.then(async () => {
          if (cancelled) return;

          const sender = (msg.senderUsername || 'nieznany').toLowerCase();
          let plaintext: string;
          try {
            plaintext = await decryptIncomingMessage(msg);
          } catch (err) {
            console.error('Błąd deszyfrowania:', err);
            plaintext = '🔒 [Nie udało się odszyfrować wiadomości]';
          }

          const date = msg.createdAt ? new Date(msg.createdAt) : new Date();
          const timeStr = `${String(date.getHours()).padStart(2, '0')}:${String(
            date.getMinutes()
          ).padStart(2, '0')}`;

          const chatMsg: Message = {
            id: `srv-${msg.id}`,
            sender: 'other',
            text: plaintext,
            time: timeStr,
          };

          const isFromOtherChat = sender !== activeContactIdRef.current;
          const exists = contactsRef.current.some((c) => c.id === sender);

          if (!exists && msg.senderUsername) {
            const newContact: Contact = {
              id: sender,
              username: sender,
              name: sender.charAt(0).toUpperCase() + sender.slice(1),
              handle: `@${sender}`,
              initials: sender.slice(0, 2).toUpperCase(),
              online: onlineUsersRef.current.has(sender),
              lastMessage: plaintext,
              time: timeStr,
              unread: isFromOtherChat ? 1 : 0,
              avatarGrad: 'avatar-grad-2',
            };
            setDirectContacts((prev) => {
              const hasOnlyMocks = prev.every((c) => !c.username);
              return hasOnlyMocks ? [newContact] : [newContact, ...prev];
            });
          } else {
            setDirectContacts((prev) =>
              prev.map((c) =>
                c.id === sender
                  ? {
                      ...c,
                      lastMessage: plaintext,
                      time: timeStr,
                      unread: isFromOtherChat ? (c.unread || 0) + 1 : 0,
                    }
                  : c
              )
            );
          }

          if (isFromOtherChat) {
            showToast(`Nowa wiadomość od @${sender}`);
          }
          if (soundEnabledRef.current && (isFromOtherChat || document.hidden)) {
            playNotificationSound();
          }

          setMessagesByChat((prev) => ({
            ...prev,
            [sender]: [...(prev[sender] || []), chatMsg],
          }));

          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ event: 'ack', data: { ids: [msg.id] } }));
          }
        });
      };

      ws.onclose = (ev) => {
        setWsConnected(false);
        if (!cancelled && ev.code !== 4401 && ev.code !== 4001) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      cancelled = true;
      setWsConnected(false);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [isLoggedIn, authToken, currentUser.id]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const username = authForm.username.trim().toLowerCase();
    if (!USERNAME_RE.test(username)) {
      setAuthError('Login musi mieć 3–16 znaków (tylko małe litery, cyfry i _).');
      return;
    }
    if (!authForm.password.trim()) {
      setAuthError('Wpisz hasło.');
      return;
    }
    if (authMode === 'register' && authForm.password !== authForm.confirmPassword) {
      setAuthError('Hasła nie są identyczne.');
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = authMode === 'register' ? '/auth/register' : '/auth/login';
      const { registrationId, identityKey } = await prepareSignalRegistration();

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password: authForm.password,
          registrationId,
          identityKey,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(
          Array.isArray(data.message)
            ? data.message[0]
            : data.message || `Błąd serwera (${res.status})`
        );
        return;
      }

      if (data.token) {
        localStorage.setItem('whispers_token', data.token);
        setAuthToken(data.token);
        await uploadPreKeys(data.token);
      }
      if (data.deviceId !== undefined) {
        localStorage.setItem('whispers_device_id', String(data.deviceId));
      }

      const finalUsername = data.username || username;
      const userId = String(data.userId || '');

      setCurrentUser({
        id: userId,
        name: finalUsername.charAt(0).toUpperCase() + finalUsername.slice(1),
        handle: `@${finalUsername}`,
      });

      await loadUsersFromDb(userId, data.token);
      setIsLoggedIn(true);
      showToast(
        authMode === 'register'
          ? `Zarejestrowano i wgrano klucze E2EE (urządzenie #${data.deviceId ?? 1})`
          : `Zalogowano jako @${finalUsername} (klucze E2EE aktywne)`
      );
    } catch (err: any) {
      setAuthError(err?.message || 'Brak połączenia z backendem (czy stoi na localhost:3001?)');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    const token = authToken || localStorage.getItem('whispers_token');
    if (token) {
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
      localStorage.removeItem('whispers_token');
      localStorage.removeItem('whispers_device_id');
    }
    resetSignalState();
    onlineUsersRef.current.clear();
    setWsConnected(false);
    setManualStatus(null);
    setAuthToken(null);
    setIsSettingsOpen(false);
    setIsEmojiOpen(false);
    setIsLoggedIn(false);
    document.title = 'Whispers';
    showToast('Wylogowano i usunięto sesję urządzenia');
  };

  const handleDemoBypass = () => {
    const fallbackName = authForm.username.trim() || 'Mikołaj';
    setCurrentUser({
      id: 'demo',
      name: fallbackName.charAt(0).toUpperCase() + fallbackName.slice(1),
      handle: `@${fallbackName.toLowerCase()}`,
    });
    setDirectContacts(DIRECT_CONTACTS);
    setActiveContact(DIRECT_CONTACTS[0]);
    setWsConnected(true);
    setIsLoggedIn(true);
    showToast('Tryb offline (demo bez backendu)');
  };

  const handleCreateLocalGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newGroupName.trim();
    if (!trimmed) return;

    const totalMembers = selectedGroupMembers.length + 1;
    const words = trimmed.split(/\s+/);
    const initials =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : trimmed.slice(0, 2).toUpperCase();

    const newGroup: Contact = {
      id: `grp-${Date.now()}`,
      name: trimmed,
      handle: `${totalMembers} ${totalMembers === 1 ? 'członek' : 'członków'} · lokalnie`,
      initials,
      online: true,
      lastMessage: 'Nowy pokój grupowy (UI)',
      time: 'Teraz',
      avatarGrad: `avatar-grad-${(groupContacts.length % 6) + 1}`,
      isGroup: true,
    };

    setGroupContacts((prev) => [newGroup, ...prev]);
    setNavTab('groups');
    setActiveContact(newGroup);
    setNewGroupName('');
    setSelectedGroupMembers([]);
    setIsGroupModalOpen(false);
    showToast(`Utworzono grupę „${trimmed}” (tryb lokalny)`);
  };

  const toggleGroupMember = (id: string) => {
    setSelectedGroupMembers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || isSending) return;

    setIsEmojiOpen(false);
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const chatId = activeContact.id;

    if (authToken && currentUser.id !== 'demo' && activeContact.username && !activeContact.isGroup) {
      setIsSending(true);
      try {
        await encryptAndSendMessage(activeContact.username, text, authToken);
        const newMsg: Message = {
          id: `msg-${Date.now()}`,
          sender: 'me',
          text,
          time: timeStr,
          status: 'delivered',
        };
        setMessagesByChat((prev) => ({
          ...prev,
          [chatId]: [...(prev[chatId] || []), newMsg],
        }));
        setDirectContacts((prev) =>
          prev.map((c) => (c.id === chatId ? { ...c, lastMessage: `Ty: ${text}`, time: timeStr } : c))
        );
        setDraft('');
      } catch (err: any) {
        showToast(`Błąd wysyłania: ${err?.message || 'brak kluczy odbiorcy'}`);
      } finally {
        setIsSending(false);
      }
      return;
    }

    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      sender: 'me',
      text,
      time: timeStr,
      status: 'delivered',
    };
    setMessagesByChat((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] || currentMessages), newMsg],
    }));
    if (activeContact.isGroup) {
      setGroupContacts((prev) =>
        prev.map((g) => (g.id === chatId ? { ...g, lastMessage: `Ty: ${text}`, time: timeStr } : g))
      );
    }
    setDraft('');
  };

  return (
    <div
      className="whispers-root"
      style={{
        fontFamily:
          fontStyle === 'JetBrains Mono'
            ? 'var(--font-geist-mono), monospace'
            : fontStyle === 'Szeryfowa'
            ? 'Georgia, serif'
            : 'var(--font-geist-sans), sans-serif',
      }}
    >
      <div className="bg-flame-layer">
        <motion.div
          animate={
            flameAnim
              ? { x: ['-5%', '8%', '-3%'], y: ['4%', '-8%', '6%'], scale: [1, 1.18, 0.96, 1] }
              : { x: 0, y: 0, scale: 1 }
          }
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="flame-blob flame-blob-1"
        />
        <motion.div
          animate={
            flameAnim
              ? { x: ['6%', '-10%', '4%'], y: ['-6%', '10%', '-4%'], scale: [1.1, 0.92, 1.15, 1.1] }
              : { x: 0, y: 0, scale: 1 }
          }
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          className="flame-blob flame-blob-2"
        />
        <motion.div
          animate={
            flameAnim
              ? { x: ['0%', '12%', '-8%', '0%'], y: ['8%', '-12%', '4%', '8%'], opacity: [0.22, 0.38, 0.2, 0.22] }
              : { opacity: 0.2 }
          }
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
          className="flame-blob flame-blob-3"
        />
        <div className="bg-vignette" />
      </div>

      <motion.div
        animate={{
          filter: isLoggedIn ? 'blur(0px) brightness(1)' : 'blur(16px) brightness(0.45)',
          scale: isLoggedIn ? 1 : 0.98,
        }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className={`app-layout ${!isLoggedIn ? 'app-layout--locked' : ''}`}
      >
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="left-sector"
        >
          <motion.div
            initial={false}
            animate={{
              height: isSettingsOpen ? '100%' : '76px',
            }}
            transition={{
              type: 'spring',
              stiffness: 340,
              damping: 34,
              mass: 0.9,
            }}
            className={`glass-panel profile-card ${isSettingsOpen ? 'profile-card--expanded' : ''}`}
          >
            <div className="profile-top-bar">
              <div className="profile-info">
                <div className="avatar-wrap">
                  <div className={`profile-avatar ${avatarGrad}`}>
                    {(currentUser.name || 'WH').slice(0, 2).toUpperCase()}
                  </div>
                  <span
                    className={`status-dot status-dot--lg ${
                      userStatus === 'online'
                        ? 'status-dot--online'
                        : userStatus === 'away'
                        ? 'status-dot--away'
                        : 'status-dot--offline'
                    }`}
                  />
                </div>
                <div className="profile-meta">
                  <div className="profile-name-row">
                    <span className="profile-name">{currentUser.name || 'Użytkownik'}</span>
                    <span className="online-badge">
                      {userStatus === 'online'
                        ? 'Online'
                        : userStatus === 'away'
                        ? 'Zaraz wracam'
                        : 'Offline'}
                    </span>
                  </div>
                  <p className="profile-handle">{currentUser.handle} · Whispers</p>
                </div>
              </div>

              <div className="profile-actions">
                <button
                  onClick={() => setIsSettingsOpen((prev) => !prev)}
                  title={isSettingsOpen ? 'Zamknij ustawienia' : 'Ustawienia'}
                  className={`icon-btn ${isSettingsOpen ? 'icon-btn--active' : ''}`}
                >
                  <Settings size={16} />
                </button>
                <button
                  onClick={handleLogout}
                  title="Wyloguj (usuń sesję urządzenia)"
                  className="icon-btn icon-btn--logout"
                >
                  <LogOut size={16} />
                </button>
              </div>
            </div>

            <AnimatePresence>
              {isSettingsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.25, delay: 0.05 }}
                  className="settings-body"
                >
                  <div className="settings-divider" />

                  <div className="settings-scroll">
                    <div className="settings-section">
                      <span className="settings-label">
                        Status obecności 
                      </span>
                      <div className="settings-grid-3">
                        {(
                          [
                            { id: 'online', label: 'Online', color: '#22c55e' },
                            { id: 'away', label: 'Zaraz wracam', color: '#facc15' },
                            { id: 'offline', label: 'Offline', color: '#71717a' },
                          ] as const
                        ).map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              if (manualStatus === st.id) {
                                setManualStatus(null);
                                showToast('Status: Auto (WebSocket)');
                              } else {
                                setManualStatus(st.id);
                                showToast(`Status: ${st.label} (ręczny)`);
                              }
                            }}
                            className={`settings-pill ${
                              userStatus === st.id ? 'settings-pill--active' : ''
                            }`}
                          >
                            <span className="dot-mini" style={{ background: st.color }} />
                            <span>{st.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="settings-section">
                      <span className="settings-label">Nazwa wyświetlana</span>
                      <input
                        type="text"
                        value={currentUser.name}
                        maxLength={20}
                        onChange={(e) =>
                          setCurrentUser((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="form-input settings-input"
                      />
                    </div>

                    <div className="settings-section">
                      <span className="settings-label">Kolor awatara</span>
                      <div className="settings-avatar-row">
                        {[
                          'avatar-grad-1',
                          'avatar-grad-2',
                          'avatar-grad-3',
                          'avatar-grad-4',
                          'avatar-grad-5',
                          'avatar-grad-6',
                        ].map((grad) => (
                          <button
                            key={grad}
                            type="button"
                            onClick={() => setAvatarGrad(grad)}
                            className={`settings-swatch ${grad} ${
                              avatarGrad === grad ? 'settings-swatch--active' : ''
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="settings-section">
                      <span className="settings-label">Motyw kolorystyczny</span>
                      <div className="settings-grid-2">
                        {THEMES.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              setAccentTheme(t.id);
                              showToast(`Motyw: ${t.label}`);
                            }}
                            className={`settings-pill ${
                              accentTheme === t.id ? 'settings-pill--active' : ''
                            }`}
                          >
                            <span
                              className="theme-swatch-dual"
                              style={{ background: `linear-gradient(135deg, ${t.c1} 50%, ${t.c2} 50%)` }}
                            />
                            <span>{t.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="settings-section">
                      <span className="settings-label">Czcionka interfejsu</span>
                      <div className="settings-grid-3">
                        {['Geist Sans', 'JetBrains Mono', 'Szeryfowa'].map((font) => (
                          <button
                            key={font}
                            type="button"
                            onClick={() => setFontStyle(font)}
                            className={`settings-pill ${
                              fontStyle === font ? 'settings-pill--active' : ''
                            }`}
                          >
                            {font}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="settings-section">
                      <span className="settings-label">Prywatność i efekty</span>

                      <div className="settings-toggle-row">
                        <span>Animowane płomienie w tle</span>
                        <button
                          type="button"
                          onClick={() => setFlameAnim((p) => !p)}
                          className={`settings-switch ${flameAnim ? 'settings-switch--on' : ''}`}
                        >
                          <span className="settings-switch-knob" />
                        </button>
                      </div>

                      <div className="settings-toggle-row">
                        <span>Dźwięki powiadomień</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !soundEnabled;
                            setSoundEnabled(next);
                            if (next) playNotificationSound();
                            showToast(
                              next
                                ? 'Powiadomienia dźwiękowe włączone'
                                : 'Powiadomienia dźwiękowe wyłączone'
                            );
                          }}
                          className={`settings-switch ${soundEnabled ? 'settings-switch--on' : ''}`}
                        >
                          <span className="settings-switch-knob" />
                        </button>
                      </div>
                    </div>

                    <div className="settings-section">
                      <span className="settings-label">Informacje o koncie i E2EE</span>
                      <div className="settings-info-box">
                        <div className="settings-info-row">
                          <span>Handle:</span>
                          <span className="settings-info-val">{currentUser.handle}</span>
                        </div>
                        <div className="settings-info-row">
                          <span>ID w bazie MySQL:</span>
                          <span className="settings-info-val">#{currentUser.id || 'offline'}</span>
                        </div>
                        <div className="settings-info-row">
                          <span>Protokół klucza:</span>
                          <span className="settings-info-val">Signal X3DH + Double Ratchet</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <motion.div
            animate={{
              opacity: isSettingsOpen ? 0.12 : 1,
              scale: isSettingsOpen ? 0.97 : 1,
            }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="left-lower left-lower--offset"
          >
            <div className="glass-panel nav-rail">
              <div className="nav-rail-top">
                <div className="brand-mark">
                  <Flame size={20} />
                </div>

                <div className="rail-divider" />

                <button
                  onClick={() => {
                    setNavTab('direct');
                    if (directContacts[0]) handleSelectContact(directContacts[0]);
                  }}
                  title="Wiadomości 1-na-1"
                  className="rail-btn"
                >
                  {navTab === 'direct' && (
                    <motion.div
                      layoutId="navPill"
                      className="rail-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <MessageSquare
                    size={20}
                    className={`rail-icon ${navTab === 'direct' ? 'rail-icon--active' : ''}`}
                  />
                </button>

                <button
                  onClick={() => {
                    setNavTab('groups');
                    if (groupContacts[0]) handleSelectContact(groupContacts[0]);
                  }}
                  title="Czaty grupowe"
                  className="rail-btn"
                >
                  {navTab === 'groups' && (
                    <motion.div
                      layoutId="navPill"
                      className="rail-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <Users
                    size={20}
                    className={`rail-icon ${navTab === 'groups' ? 'rail-icon--active' : ''}`}
                  />
                </button>

                <button
                  onClick={() => setIsGroupModalOpen(true)}
                  title="Utwórz nową grupę (lokalnie)"
                  className="rail-add-btn"
                >
                  <Plus size={20} />
                </button>
              </div>

              <div title="Szyfrowanie End-to-End aktywne" className="e2ee-shield-badge">
                <ShieldCheck size={16} />
              </div>
            </div>

            <div className="glass-panel contacts-panel">
              <div className="contacts-header">
                <h2 className="contacts-title">
                  {navTab === 'direct' ? 'Znajomi' : 'Grupy'}
                </h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="contacts-online-count">
                    {currentContacts.filter((c) => c.online).length} online
                  </span>
                  {navTab === 'direct' && currentUser.id !== 'demo' && (
                    <button
                      type="button"
                      onClick={() =>
                        loadUsersFromDb(currentUser.id, authToken || undefined, true)
                      }
                      disabled={isRefreshingUsers}
                      title="Odśwież listę znajomych z bazy"
                      className="icon-btn"
                      style={{ width: '26px', height: '26px', padding: 0 }}
                    >
                      <motion.span
                        animate={{ rotate: isRefreshingUsers ? 360 : 0 }}
                        transition={{
                          duration: 0.7,
                          repeat: isRefreshingUsers ? Infinity : 0,
                          ease: 'linear',
                        }}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <RefreshCw size={13} />
                      </motion.span>
                    </button>
                  )}
                </div>
              </div>

              <div className="search-box">
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Szukaj rozmowy..."
                  className="search-input"
                />
              </div>

              <DualKineticContacts
                contacts={currentContacts}
                activeId={activeContact.id}
                onSelect={handleSelectContact}
                searchQuery={searchQuery}
              />
            </div>
          </motion.div>
        </motion.div>

        <motion.main
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.12 }}
          className="glass-panel chat-panel"
        >
          <header className="chat-header">
            <div className="chat-header-left">
              <div className="avatar-wrap">
                <div className={`chat-avatar ${activeContact.avatarGrad}`}>
                  {activeContact.initials}
                </div>
                <span
                  className={`status-dot ${
                    activeContact.online ? 'status-dot--online' : 'status-dot--offline'
                  }`}
                />
              </div>
              <div>
                <h1 className="chat-title">{activeContact.name}</h1>
                <p className="chat-subtitle">
                  {activeContact.isGroup
                    ? activeContact.handle
                    : activeContact.online
                    ? 'Aktywny teraz'
                    : 'Offline'}
                </p>
              </div>
            </div>

            <div className="e2ee-pill">
              <Lock size={14} />
              <span>{activeContact.isGroup ? 'Podgląd lokalny' : 'Szyfrowane E2EE'}</span>
            </div>
          </header>

          <div className="messages-area">
            <div className="e2ee-banner-wrap">
              <span className="e2ee-banner">
                <Sparkles size={12} className="e2ee-banner-icon" />
                {activeContact.isGroup
                  ? 'Pokój grupowy działa lokalnie (E2EE grupowe wymaga protokołu Sender Keys)'
                  : 'Wiadomości w tym pokoju są szyfrowane kluczami po stronie klienta'}
              </span>
            </div>

            <AnimatePresence initial={false}>
              {currentMessages.map((msg) => {
                const isMe = msg.sender === 'me';
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 12, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className={`msg-row ${isMe ? 'msg-row--me' : 'msg-row--other'}`}
                  >
                    <div className={`msg-bubble ${isMe ? 'msg-bubble--me' : 'msg-bubble--other'}`}>
                      <p className="msg-text">{msg.text}</p>
                      <div className={`msg-meta ${isMe ? 'msg-meta--me' : 'msg-meta--other'}`}>
                        <span>{msg.time}</span>
                        {isMe && msg.status === 'read' && <CheckCheck size={14} className="tick-read" />}
                        {isMe && msg.status === 'delivered' && <CheckCheck size={14} className="tick-dim" />}
                        {isMe && msg.status === 'sent' && <Check size={14} className="tick-dim" />}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="composer-form"
            style={{ position: 'relative' }}
          >
            <AnimatePresence>
              {isEmojiOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className="glass-panel"
                  style={{
                    position: 'absolute',
                    bottom: '74px',
                    left: '20px',
                    padding: '10px',
                    borderRadius: '14px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(6, 1fr)',
                    gap: '4px',
                    zIndex: 30,
                  }}
                >
                  {EMOJI_LIST.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setDraft((prev) => prev + emoji)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        fontSize: '18px',
                        padding: '6px',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        lineHeight: 1,
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="composer-bar">
              <button
                type="button"
                onClick={() => setIsEmojiOpen((prev) => !prev)}
                title="Wstaw emotkę"
                className="composer-emoji-btn"
              >
                <Smile size={20} />
              </button>

              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onFocus={() => setIsEmojiOpen(false)}
                placeholder={`Napisz zaszyfrowaną wiadomość do ${activeContact.name}...`}
                className="composer-input"
              />

              <motion.button
                whileTap={{ scale: 0.92 }}
                type="submit"
                disabled={isSending}
                className="composer-send-btn"
              >
                <span>{isSending ? '...' : 'Wyślij'}</span>
                <Send size={14} />
              </motion.button>
            </div>
          </form>
        </motion.main>
      </motion.div>

      {/* Modal tworzenia nowej grupy (lokalnie) */}
      <AnimatePresence>
        {isGroupModalOpen && isLoggedIn && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-backdrop"
            onClick={() => setIsGroupModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="glass-panel modal-card"
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: '400px' }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '16px',
                }}
              >
                <h2 className="modal-title" style={{ fontSize: '18px', margin: 0 }}>
                  Nowa grupa (lokalnie)
                </h2>
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="icon-btn"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreateLocalGroup} className="auth-form">
                <div>
                  <label className="form-label">Nazwa grupy</label>
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="np. Zespół Frontend"
                    maxLength={28}
                    className="form-input"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="form-label">
                    Dodaj uczestników ({selectedGroupMembers.length} wybranych)
                  </label>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                      maxHeight: '130px',
                      overflowY: 'auto',
                      marginTop: '6px',
                    }}
                  >
                    {directContacts.length === 0 ? (
                      <span style={{ fontSize: '12px', color: '#a1a1aa' }}>
                        Brak znajomych na liście — grupa powstanie z Tobą jako jedynym członkiem.
                      </span>
                    ) : (
                      directContacts.map((c) => {
                        const selected = selectedGroupMembers.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => toggleGroupMember(c.id)}
                            className={`settings-pill ${selected ? 'settings-pill--active' : ''}`}
                          >
                            {c.name}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={!newGroupName.trim()}
                  className="auth-submit-btn"
                >
                  Utwórz grupę
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal logowania i rejestracji */}
      <AnimatePresence>
        {!isLoggedIn && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="modal-backdrop"
          >
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="glass-panel modal-card"
            >
              <div className="modal-glow" />

              <div className="modal-brand">
                <div className="modal-logo">
                  <Flame size={28} />
                </div>
                <h1 className="modal-title">Whispers</h1>
                <p className="modal-subtitle">
                  <Lock size={12} className="modal-subtitle-icon" />
                  Szyfrowany komunikator czasu rzeczywistego
                </p>
              </div>

              <div className="auth-tabs">
                {(['login', 'register'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setAuthMode(mode);
                      setAuthError('');
                    }}
                    className="auth-tab-btn"
                  >
                    {authMode === mode && (
                      <motion.div
                        layoutId="authTabPill"
                        className="auth-tab-pill"
                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      />
                    )}
                    <span className={`auth-tab-label ${authMode === mode ? 'auth-tab-label--active' : ''}`}>
                      {mode === 'login' ? 'Logowanie' : 'Rejestracja'}
                    </span>
                  </button>
                ))}
              </div>

              <form onSubmit={handleAuthSubmit} className="auth-form">
                <div>
                  <label className="form-label">Nazwa użytkownika (a-z, 0-9, _)</label>
                  <input
                    type="text"
                    value={authForm.username}
                    onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                    placeholder="np. mikolaj_01"
                    maxLength={16}
                    className="form-input"
                  />
                </div>

                <div>
                  <label className="form-label">Hasło</label>
                  <input
                    type="password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                    placeholder="••••••••"
                    className="form-input"
                  />
                </div>

                <AnimatePresence mode="popLayout">
                  {authMode === 'register' && (
                    <motion.div
                      key="confirm-field"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="form-group-anim"
                    >
                      <label className="form-label">Powtórz hasło</label>
                      <input
                        type="password"
                        value={authForm.confirmPassword}
                        onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                        placeholder="••••••••"
                        className="form-input"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {authError && <p className="form-error">{authError}</p>}

                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={isSubmitting}
                  className="auth-submit-btn"
                >
                  {isSubmitting
                    ? 'Łączenie z serwerem...'
                    : authMode === 'login'
                    ? 'Wejdź do Whispers'
                    : 'Utwórz szyfrowane konto'}
                </motion.button>

                <button
                  type="button"
                  onClick={handleDemoBypass}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#a1a1aa',
                    fontSize: '11px',
                    cursor: 'pointer',
                    marginTop: '2px',
                    textDecoration: 'underline',
                  }}
                >
                  Wejdź w tryb offline (demo)
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            className="toast-box"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}