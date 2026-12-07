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
  Copy,
  KeyRound,
} from 'lucide-react';
import './whispers.css';

const API_URL = 'http://localhost:3001';
const USERNAME_RE = /^[a-z0-9_]{3,16}$/;

function generateSignalDevicePayload(): { registrationId: number; identityKey: string } {
  const registrationId = Math.floor(Math.random() * 16384);
  const keyBytes = new Uint8Array(33);
  keyBytes[0] = 0x05;
  window.crypto.getRandomValues(keyBytes.subarray(1));

  const identityKey = btoa(String.fromCharCode(...keyBytes));
  localStorage.setItem('whispers_public_key', identityKey);
  return { registrationId, identityKey };
}

interface Contact {
  id: string;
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
  { id: '1', name: 'Wiktor M.', handle: '@wiktor.mob', initials: 'WM', online: false, lastMessage: 'Hej! Czy to zadowoli wielmożne państwo?', time: '15:20', avatarGrad: 'avatar-grad-3' },
  { id: '2', name: 'Ewa M.', handle: '@ewa.po', initials: 'EM', online: true, lastMessage: 'JD.', time: '17:04', unread: 2, avatarGrad: 'avatar-grad-1' },
  { id: '3', name: 'Oliwier P.', handle: '@oliwier.be', initials: 'OP', online: true, lastMessage: 'Kanał z Oliwier P. jest zabezpieczony szyfrowaniem E2EE.', time: '16:51', avatarGrad: 'avatar-grad-2' },
  { id: '4', name: 'Samuel Z.', handle: '@samuel.sm', initials: 'SZ', online: true, lastMessage: 'Jestem rudy', time: '14:12', unread: 1, avatarGrad: 'avatar-grad-4' },
  { id: '5', name: 'Krzysztof Krawczyk', handle: '@kacper', initials: 'KK', online: true, lastMessage: 'Parostatkiem w piękny rejs', time: '13:45', avatarGrad: 'avatar-grad-5' },
  { id: '6', name: 'Adam Małysz', handle: '@maja', initials: 'AM', online: false, lastMessage: '151.5m w Willingen', time: '12:30', avatarGrad: 'avatar-grad-6' },
  { id: '7', name: 'Robert Kubica', handle: '@tomek', initials: 'RK', online: true, lastMessage: 'Niecierpię Andory', time: '11:05', avatarGrad: 'avatar-grad-2' },
  { id: '8', name: 'Mao Zedong', handle: '@zosia', initials: 'MZ', online: false, lastMessage: 'hmm', time: 'Wczoraj', avatarGrad: 'avatar-grad-3' },
  { id: '9', name: 'Norbert Gierczak', handle: '@filip', initials: 'NG', online: true, lastMessage: 'JDJDJD', time: 'Wczoraj', avatarGrad: 'avatar-grad-4' },
  { id: '10', name: 'Sebastian Rakieta', handle: '@natalia', initials: 'SR', online: true, lastMessage: 'dzien dobry.', time: 'Wczoraj', avatarGrad: 'avatar-grad-6' },
];

const GROUP_CONTACTS: Contact[] = [
  { id: 'g1', name: 'Projekt PPZ', handle: '5 członków', initials: 'PP', online: true, lastMessage: 'To dobrze, że dobrze.', time: '17:08', unread: 3, avatarGrad: 'avatar-grad-2', isGroup: true },
];

const INITIAL_MESSAGES: Record<string, Message[]> = {
  '1': [
    { id: 'm1', sender: 'other', text: 'Hej! Czy to zadowoli wielmożne państwo?', time: '16:58' },
    { id: 'm2', sender: 'me', text: 'Nic tutaj jeszcze nie działa.', time: '17:00', status: 'read' },
    { id: 'm3', sender: 'other', text: 'Za to się świeci.', time: '17:03', status: 'read' },
    { id: 'm5', sender: 'other', text: 'Więc jest jak ma być.', time: '17:04' },
  ],
  '2': [
    { id: 'm6', sender: 'other', text: 'JD.', time: '16:45' },
    { id: 'm7', sender: 'me', text: 'Przyjdź na IEMa, powiedz to samo. Tacy ludzi jak ty istnieją tylko w internecie.', time: '16:48', status: 'delivered' },
    { id: 'm8', sender: 'other', text: 'A potem przyleciał smok i...', time: '16:51' },
  ],
  'g1': [
    { id: 'm9', sender: 'other', text: 'Hej. Co tam?', time: '17:01' },
    { id: 'm10', sender: 'me', text: 'Dobrze, a u ciebie?', time: '17:05', status: 'read' },
    { id: 'm11', sender: 'other', text: 'Też dobrze.', time: '17:08' },
    { id: 'm12', sender: 'me', text: 'To dobrze, że dobrze.', time: '17:10', status: 'read' },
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
        Brak wyników dla &ldquo;{searchQuery}&rdquo;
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
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({
    username: 'mikolaj',
    password: '',
    confirmPassword: '',
  });
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentUser, setCurrentUser] = useState({ id: '', name: 'Mikołaj', handle: '@mikolaj' });

  // Stany panelu ustawień
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [userStatus, setUserStatus] = useState<'online' | 'away' | 'offline'>('online');
  const [avatarGrad, setAvatarGrad] = useState('avatar-grad-1');
  const [accentTheme, setAccentTheme] = useState('Ognisty Bursztyn');
  const [fontStyle, setFontStyle] = useState('Geist Sans');
  const [flameAnim, setFlameAnim] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [disappearingTimer, setDisappearingTimer] = useState('Wyłączone');

  const [navTab, setNavTab] = useState<'direct' | 'groups'>('direct');
  const [directContacts, setDirectContacts] = useState<Contact[]>(DIRECT_CONTACTS);
  const [activeContact, setActiveContact] = useState<Contact>(DIRECT_CONTACTS[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [messagesByChat, setMessagesByChat] = useState<Record<string, Message[]>>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentContacts = navTab === 'direct' ? directContacts : GROUP_CONTACTS;
  const currentMessages = messagesByChat[activeContact.id] || [
    {
      id: 'init-e2ee',
      sender: 'other',
      text: `Kanał z ${activeContact.name} jest zabezpieczony szyfrowaniem E2EE.`,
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

  const loadUsersFromDb = async (myUserId: string, token?: string) => {
    try {
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_URL}/users`, { headers });
      if (!res.ok) return;
      const dbUsers: Array<{ id: string; username: string; identityKey?: string }> = await res.json();

      const mapped: Contact[] = dbUsers
        .filter((u) => String(u.id) !== myUserId)
        .map((u, idx) => ({
          id: String(u.id),
          name: u.username.charAt(0).toUpperCase() + u.username.slice(1),
          handle: `@${u.username}`,
          initials: u.username.slice(0, 2).toUpperCase(),
          online: true,
          lastMessage: 'Klucz E2EE gotowy',
          time: 'Baza',
          avatarGrad: `avatar-grad-${(idx % 6) + 1}`,
          identityKey: u.identityKey,
        }));

      if (mapped.length > 0) {
        setDirectContacts(mapped);
        setActiveContact(mapped[0]);
      } else {
        setDirectContacts(DIRECT_CONTACTS);
        showToast('Zarejestruj 2. konto, żeby zobaczyć prawdziwych użytkowników z bazy');
      }
    } catch {
      // Zostajemy na mockach
    }
  };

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
      const { registrationId, identityKey } = generateSignalDevicePayload();
      const payload = {
        username,
        password: authForm.password,
        registrationId,
        identityKey,
      };

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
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
          ? `Zarejestrowano! ID: ${userId}, urządzenie #${data.deviceId ?? 1}`
          : `Zalogowano jako @${finalUsername}`
      );
    } catch {
      setAuthError('Brak połączenia z backendem (czy stoi na localhost:3001 z CORS?)');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    const token = localStorage.getItem('whispers_token');
    if (token) {
      await fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
      localStorage.removeItem('whispers_token');
      localStorage.removeItem('whispers_device_id');
    }
    setIsSettingsOpen(false);
    setIsLoggedIn(false);
    showToast('Wylogowano i usunięto sesję urządzenia');
  };

  const handleDemoBypass = () => {
    const fallbackName = authForm.username.trim() || 'Mikołaj';
    setCurrentUser({
      id: 'demo',
      name: fallbackName.charAt(0).toUpperCase() + fallbackName.slice(1),
      handle: `@${fallbackName.toLowerCase()}`,
    });
    setIsLoggedIn(true);
    showToast('Tryb offline (demo bez backendu)');
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      sender: 'me',
      text: draft.trim(),
      time: timeStr,
      status: 'delivered',
    };

    const chatId = activeContact.id;
    setMessagesByChat((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] || currentMessages), newMsg],
    }));
    setDraft('');
  };

  const handleCopyPublicKey = () => {
    const key = localStorage.getItem('whispers_public_key') || 'Brak wygenerowanego klucza w tej sesji';
    navigator.clipboard.writeText(key);
    showToast('Skopiowano 33-bajtowy klucz publiczny E2EE');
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
          {/* JEDEN PANEL KTÓRY PŁYNNIE ROZCIĄGA SWOJĄ WYSOKOŚĆ OD GÓRY W DÓŁ */}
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
            {/* GÓRNY PASEK — ZAWSZE PRZYKLEJONY DO GÓRY */}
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

            {/* ZAWARTOŚĆ USTAWIEŃ — ODSŁANIA SIĘ WRAZ Z ROZCIĄGANIEM KARTY */}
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
                      <span className="settings-label">Status obecności</span>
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
                              setUserStatus(st.id);
                              showToast(`Status: ${st.label}`);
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
                        {[
                          'Pomarańczowy',
                          'Niebieski',
                          'Fioeltowy',
                          'Zielony',
                        ].map((theme) => (
                          <button
                            key={theme}
                            type="button"
                            onClick={() => {
                              setAccentTheme(theme);
                              showToast(`Motyw „${theme}” (podgląd UI)`);
                            }}
                            className={`settings-pill ${
                              accentTheme === theme ? 'settings-pill--active' : ''
                            }`}
                          >
                            {theme}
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
                        <span>Dźwięki powiadomień (wkrótce)</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSoundEnabled((p) => !p);
                            showToast('Moduł dźwięków wpadnie w kolejnym sprincie');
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
                          <span className="settings-info-val">Signal Curve25519 (33B)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* DOLNE PANELE — ZAWSZE NA SWOIM MIEJSCU, BEZ SKAKANIA */}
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
                    if (directContacts[0]) setActiveContact(directContacts[0]);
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
                    setActiveContact(GROUP_CONTACTS[0]);
                  }}
                  title="Czaty grupowe (Sprint 3)"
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
                  onClick={() => showToast('Tworzenie pokoi grupowych wjeżdża w Sprincie 3')}
                  title="Nowy pokój grupowy"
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
                <span className="contacts-online-count">
                  {currentContacts.filter((c) => c.online).length} online
                </span>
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
                onSelect={setActiveContact}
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
              <span>Szyfrowane E2EE</span>
            </div>
          </header>

          <div className="messages-area">
            <div className="e2ee-banner-wrap">
              <span className="e2ee-banner">
                <Sparkles size={12} className="e2ee-banner-icon" />
                Wiadomości w tym pokoju są szyfrowane kluczami po stronie klienta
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

          <form onSubmit={handleSendMessage} className="composer-form">
            <div className="composer-bar">
              <button
                type="button"
                onClick={() => showToast('Selektor emotek wchodzi w Sprincie 4')}
                title="Emotki (Sprint 4)"
                className="composer-emoji-btn"
              >
                <Smile size={20} />
              </button>

              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Napisz zaszyfrowaną wiadomość do ${activeContact.name}...`}
                className="composer-input"
              />

              <motion.button whileTap={{ scale: 0.92 }} type="submit" className="composer-send-btn">
                <span>Wyślij</span>
                <Send size={14} />
              </motion.button>
            </div>
          </form>
        </motion.main>
      </motion.div>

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