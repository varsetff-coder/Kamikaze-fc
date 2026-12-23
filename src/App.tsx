import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Banknote,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareLock,
  MessagesSquare,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  AppNotification,
  CLUB_CODE,
  CLUB_NAME,
  ChatMessage,
  ChatTag,
  ClubNewsItem,
  ClubRule,
  ClubState,
  DirectMessage,
  FineRecord,
  FineStatus,
  FormationState,
  GroupChatMessage,
  MatchCallUp,
  MatchRsvp,
  MemberProfile,
  NavTab,
  PlayerStatRecord,
  PositionGroup,
  RsvpStatus,
  TrainingAttendanceStatus,
  TrainingRsvp,
  TrainingSession,
  TrainingVideo,
} from './types';
import { FORMATION_PRESETS } from './data/seed';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from './lib/firebase';
import {
  AuthGate,
  PlayerProfileCompletionPayload,
  PlayerRegisterPayload,
} from './components/AuthGate';
import { ClubCrest } from './components/ClubCrest';
import { Avatar } from './components/Avatar';
import { ProfileModal } from './components/ProfileModal';
import { OverviewView } from './components/OverviewView';
import { SquadView } from './components/SquadView';
import { FormationBoardView } from './components/FormationBoardView';
import { MatchesView } from './components/MatchesView';
import { TrainingView } from './components/TrainingView';
import { PlayerStatsView } from './components/PlayerStatsView';
import { FinesView } from './components/FinesView';
import { RulesView } from './components/RulesView';
import { ChatView } from './components/ChatView';
import { GroupChatView } from './components/GroupChatView';
import { DirectChatView } from './components/DirectChatView';
import { NotificationBell } from './components/NotificationBell';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TrainingAlarmOverlay } from './components/TrainingAlarmOverlay';
import {
  TRAINING_ALARM_DURATION_SEC,
  isAlarmDoneForSession,
  markAlarmDoneForSession,
  stopTrainingAlarm,
  unlockAlarmAudio,
} from './utils/alarm';
import {
  getNotificationPermission,
  loadSoundEnabled,
  loadStoredNotifications,
  playNotificationChime,
  registerServiceWorker,
  requestPhoneNotificationPermission,
  saveSoundEnabled,
  saveStoredNotifications,
  showPhoneNotification,
} from './utils/notifications';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', label: 'Home', icon: Home },
  { id: 'matches', label: 'New Match', icon: CalendarDays },
  { id: 'group-chat', label: 'Group Chat', icon: MessagesSquare },
  { id: 'direct-chat', label: 'Direct Messages', icon: MessageCircle },
  { id: 'tactics', label: 'Formation', icon: LayoutGrid },
  { id: 'training', label: 'Training', icon: Video },
  { id: 'player-stats', label: 'Player Stats', icon: BarChart3 },
  { id: 'fines', label: 'Fines', icon: Banknote },
  { id: 'squad', label: 'Squad', icon: SquadIcon },
  { id: 'rules', label: 'Rules', icon: BookOpen },
  { id: 'chat', label: 'Manager Chat', icon: MessageSquareLock },
];

function SquadIcon({ className }: { className?: string }) {
  return <Users className={className} />;
}

const DEFAULT_FORMATION: FormationState = {
  activeFormation: '2-2-1',
  slots: FORMATION_PRESETS['2-2-1'].map((s) => ({ ...s, playerId: null })),
  tacticalNotes: 'Keep compact shape and press quickly when the ball goes wide.',
  updatedAt: new Date().toISOString(),
};

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  if (value && typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function isHttpUrl(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 500 && /^https?:\/\//.test(value);
}

function isAvatarUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 60000) return false;
  return /^https?:\/\//.test(value) || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value);
}

function isBannerUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 8 || value.length > 350000) return false;
  return /^https?:\/\//.test(value) || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value);
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [ownPlayerDoc, setOwnPlayerDoc] = useState<MemberProfile | null>(null);
  const [ownPlayerLoaded, setOwnPlayerLoaded] = useState(false);
  const [isListedAdmin, setIsListedAdmin] = useState(false);

  const [players, setPlayers] = useState<MemberProfile[]>([]);
  const [privateInfoMap, setPrivateInfoMap] = useState<Record<string, { email: string; phone: string }>>({});
  const [rules, setRules] = useState<ClubRule[]>([]);
  const [formation, setFormation] = useState<FormationState>(DEFAULT_FORMATION);
  const [trainingVideos, setTrainingVideos] = useState<TrainingVideo[]>([]);
  const [rawTrainingSessions, setRawTrainingSessions] = useState<
    Array<Omit<TrainingSession, 'rsvps'>>
  >([]);
  const [trainingRsvps, setTrainingRsvps] = useState<
    Record<string, Record<string, TrainingRsvp>>
  >({});
  const [activeAlarmSession, setActiveAlarmSession] = useState<TrainingSession | null>(null);
  const [isTestAlarm, setIsTestAlarm] = useState(false);
  const [playerStatsMap, setPlayerStatsMap] = useState<Record<string, PlayerStatRecord>>({});
  const [fines, setFines] = useState<FineRecord[]>([]);
  const [rawMatches, setRawMatches] = useState<Array<Omit<MatchCallUp, 'rsvps'>>>([]);
  const [matchRsvps, setMatchRsvps] = useState<Record<string, Record<string, MatchRsvp>>>({});
  const [groupMessages, setGroupMessages] = useState<GroupChatMessage[]>([]);
  const [groupLastReadMs, setGroupLastReadMs] = useState<number>(0);
  const [privateMessages, setPrivateMessages] = useState<ChatMessage[]>([]);
  const [sentDirectMessages, setSentDirectMessages] = useState<DirectMessage[]>([]);
  const [receivedDirectMessages, setReceivedDirectMessages] = useState<DirectMessage[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileModalTarget, setProfileModalTarget] = useState<MemberProfile | null>(null);
  const [chatPlayerTarget, setChatPlayerTarget] = useState<string | null>(null);
  const [directPeerTarget, setDirectPeerTarget] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [registrationCodeRequired, setRegistrationCodeRequired] = useState(false);
  const [registrationCode, setRegistrationCode] = useState('');
  const [registrationCodeEnabled, setRegistrationCodeEnabled] = useState(true);
  const [bannerUrl, setBannerUrl] = useState<string | undefined>(undefined);
  const [news, setNews] = useState<ClubNewsItem[]>([]);
  const [groupMentionTarget, setGroupMentionTarget] = useState<string | null>(null);
  const [adminCheckLoaded, setAdminCheckLoaded] = useState(false);

  // Notifications & Service Worker state
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [activeToast, setActiveToast] = useState<AppNotification | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    () => getNotificationPermission()
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const toastTimerRef = useRef<number | null>(null);
  const activeTabRef = useRef<NavTab>('overview');
  const soundEnabledRef = useRef(true);
  const emitNotifRef = useRef<
    (payload: {
      id: string;
      type: AppNotification['type'];
      title: string;
      body: string;
      tab: NavTab;
      targetId?: string | null;
    }) => void
  >(() => {});

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    void registerServiceWorker();
    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'KKFC_NOTIFICATION_CLICK') {
        const tab = event.data.tab as NavTab | undefined;
        const targetId = event.data.targetId as string | null | undefined;
        if (tab) {
          setActiveTab(tab);
          if (tab === 'direct-chat' && targetId) {
            setDirectPeerTarget(targetId);
          } else if (tab === 'chat' && targetId) {
            setChatPlayerTarget(targetId);
          }
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, []);

  // Unlock Web Audio API on first tap/click so scheduled training alarm rings loudly immediately
  useEffect(() => {
    const unlock = () => unlockAlarmAudio();
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // 1. Auth state listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setOwnPlayerDoc(null);
        setOwnPlayerLoaded(false);
        setIsListedAdmin(false);
        setAdminCheckLoaded(false);
        setPlayers([]);
        setPrivateInfoMap({});
        setRules([]);
        setFormation(DEFAULT_FORMATION);
        setTrainingVideos([]);
        setRawTrainingSessions([]);
        setTrainingRsvps({});
        setActiveAlarmSession(null);
        setIsTestAlarm(false);
        stopTrainingAlarm();
        setPlayerStatsMap({});
        setFines([]);
        setRawMatches([]);
        setMatchRsvps({});
        setGroupMessages([]);
        setGroupLastReadMs(0);
        setPrivateMessages([]);
        setSentDirectMessages([]);
        setReceivedDirectMessages([]);
        setDirectPeerTarget(null);
        setNotifications([]);
        setActiveToast(null);
        setRegistrationCodeRequired(false);
        setRegistrationCode('');
        setRegistrationCodeEnabled(true);
        setBannerUrl(undefined);
        setNews([]);
        setGroupMentionTarget(null);
      }
    });
    return unsub;
  }, []);

  const uid = firebaseUser?.uid || null;
  const userEmail = firebaseUser?.email?.toLowerCase() || '';
  const isManager = isListedAdmin;

  // Load persisted notification feed (News & Match only), sound pref & group read timestamp per user
  useEffect(() => {
    if (!uid) return;
    const stored = loadStoredNotifications(uid).filter(
      (n) => n.type === 'news' || n.type === 'match'
    );
    setNotifications(stored);
    saveStoredNotifications(uid, stored);
    setSoundEnabled(loadSoundEnabled(uid));
    setNotifPermission(getNotificationPermission());

    try {
      const key = `kkfc_group_last_read_${uid}`;
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed > 0) {
          setGroupLastReadMs(parsed);
        } else {
          const now = Date.now();
          window.localStorage.setItem(key, String(now));
          setGroupLastReadMs(now);
        }
      } else {
        const now = Date.now();
        window.localStorage.setItem(key, String(now));
        setGroupLastReadMs(now);
      }
    } catch {
      setGroupLastReadMs(Date.now());
    }
  }, [uid]);

  const emitNotification = useCallback(
    (payload: {
      id: string;
      type: AppNotification['type'];
      title: string;
      body: string;
      tab: NavTab;
      targetId?: string | null;
    }) => {
      if (!uid) return;
      const item: AppNotification = {
        ...payload,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => {
        if (prev.some((n) => n.id === item.id)) return prev;
        const next = [item, ...prev].slice(0, 30);
        saveStoredNotifications(uid, next);
        return next;
      });

      const isAlreadyViewingTab =
        !document.hidden && activeTabRef.current === payload.tab && payload.type !== 'direct-chat';
      if (!isAlreadyViewingTab) {
        setActiveToast(item);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => {
          setActiveToast((curr) => (curr?.id === item.id ? null : curr));
        }, 5000);
        if (soundEnabledRef.current) {
          playNotificationChime();
        }
      }

      void showPhoneNotification({
        title: payload.title,
        body: payload.body,
        tab: payload.tab,
        targetId: payload.targetId,
        tag: `kkfc-${payload.id}`,
      });
    },
    [uid]
  );

  useEffect(() => {
    emitNotifRef.current = emitNotification;
  }, [emitNotification]);

  // 2. Listen to own /players/{uid}, own /playerPrivate/{uid}, and /admins/{uid}
  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubAdmin = onSnapshot(
      doc(db, 'admins', uid),
      (snap) => {
        setIsListedAdmin(snap.exists());
        setAdminCheckLoaded(true);
      },
      () => {
        setIsListedAdmin(false);
        setAdminCheckLoaded(true);
      }
    );

    const unsubPlayer = onSnapshot(
      doc(db, 'players', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setOwnPlayerDoc({
            id: String(d.id || snap.id),
            email: userEmail,
            role: d.role === 'manager' ? 'manager' : 'player',
            status: d.status || 'pending',
            name: String(d.name || firebaseUser?.displayName || 'Player'),
            age: Number(d.age || 22),
            jerseyNumber: Number(d.jerseyNumber ?? 0),
            position: String(d.position || 'Central Midfielder (CM)'),
            positionGroup: (d.positionGroup as PositionGroup) || 'MID',
            photoDataUrl: isAvatarUrl(d.avatarUrl) ? d.avatarUrl : undefined,
            joinedAt: tsToIso(d.joinedAt),
            rulesAcknowledged: Boolean(d.rulesAcknowledged),
          });
        } else {
          setOwnPlayerDoc(null);
        }
        setOwnPlayerLoaded(true);
      },
      (error) => {
        setOwnPlayerLoaded(true);
        handleFirestoreError(error, OperationType.GET, `players/${uid}`);
      }
    );

    const unsubOwnPrivate = onSnapshot(
      doc(db, 'playerPrivate', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setPrivateInfoMap((prev) => ({
            ...prev,
            [uid]: {
              email: String(d.email || userEmail),
              phone: String(d.phone || ''),
            },
          }));
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `playerPrivate/${uid}`)
    );

    const unsubRegStatus = onSnapshot(
      doc(db, 'clubMeta', 'registrationStatus'),
      (snap) => {
        setRegistrationCodeRequired(snap.exists() ? Boolean(snap.data().required) : false);
      },
      () => {
        setRegistrationCodeRequired(false);
      }
    );

    return () => {
      unsubAdmin();
      unsubPlayer();
      unsubOwnPrivate();
      unsubRegStatus();
    };
  }, [authReady, uid, userEmail, firebaseUser?.displayName]);

  const isApproved = isManager || ownPlayerDoc?.status === 'approved';
  const needsRegistration = Boolean(
    uid && adminCheckLoaded && ownPlayerLoaded && !isManager && !ownPlayerDoc
  );

  // 3. Real-time club data listeners (active ONLY once approved or manager)
  useEffect(() => {
    if (!authReady || !uid || !isApproved) return;

    const playersQuery = isManager
      ? query(collection(db, 'players'), limit(100))
      : query(collection(db, 'players'), where('status', '==', 'approved'), limit(100));

    const unsubPlayers = onSnapshot(
      playersQuery,
      (snap) => {
        const list: MemberProfile[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: String(d.id || docSnap.id),
            email: '',
            role: d.role === 'manager' ? 'manager' : 'player',
            status: d.status || 'pending',
            name: String(d.name || 'Player'),
            age: Number(d.age || 22),
            jerseyNumber: Number(d.jerseyNumber ?? 0),
            position: String(d.position || 'Central Midfielder (CM)'),
            positionGroup: (d.positionGroup as PositionGroup) || 'MID',
            photoDataUrl: isAvatarUrl(d.avatarUrl) ? d.avatarUrl : undefined,
            joinedAt: tsToIso(d.joinedAt),
            rulesAcknowledged: Boolean(d.rulesAcknowledged),
          };
        });
        setPlayers(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'players')
    );

    let unsubAllPrivate: (() => void) | undefined;
    let unsubRegConfig: (() => void) | undefined;
    if (isManager) {
      unsubAllPrivate = onSnapshot(
        query(collection(db, 'playerPrivate'), limit(100)),
        (snap) => {
          const next: Record<string, { email: string; phone: string }> = {};
          snap.docs.forEach((docSnap) => {
            const d = docSnap.data();
            next[docSnap.id] = {
              email: String(d.email || ''),
              phone: String(d.phone || ''),
            };
          });
          setPrivateInfoMap((prev) => ({ ...prev, ...next }));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'playerPrivate')
      );

      unsubRegConfig = onSnapshot(
        doc(db, 'clubMeta', 'registration'),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            setRegistrationCode(String(d.code || ''));
            setRegistrationCodeEnabled(Boolean(d.enabled));
          } else {
            setRegistrationCode('');
            setRegistrationCodeEnabled(false);
          }
        },
        (error) => handleFirestoreError(error, OperationType.GET, 'clubMeta/registration')
      );
    }

    const unsubRules = onSnapshot(
      query(collection(db, 'rules'), orderBy('number', 'asc'), limit(50)),
      (snap) => {
        setRules(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              number: String(d.number || '01'),
              title: String(d.title || ''),
              description: String(d.description || ''),
              updatedAt: tsToIso(d.updatedAt),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'rules')
    );

    const unsubFormation = onSnapshot(
      doc(db, 'clubMeta', 'formation'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setFormation({
            activeFormation: d.activeFormation || '2-2-1',
            slots: Array.isArray(d.slots) ? d.slots : DEFAULT_FORMATION.slots,
            tacticalNotes: String(d.tacticalNotes || ''),
            updatedAt: tsToIso(d.updatedAt),
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'clubMeta/formation')
    );

    const unsubBanner = onSnapshot(
      doc(db, 'clubMeta', 'banner'),
      (snap) => {
        if (snap.exists()) {
          const img = snap.data().imageUrl;
          setBannerUrl(isBannerUrl(img) ? img : undefined);
        } else {
          setBannerUrl(undefined);
        }
      },
      () => setBannerUrl(undefined)
    );

    let newsInitialized = false;
    const unsubNews = onSnapshot(
      query(collection(db, 'news'), orderBy('createdAt', 'desc'), limit(30)),
      (snap) => {
        if (!newsInitialized) {
          newsInitialized = true;
        } else {
          snap.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const d = change.doc.data();
              if (d.title) {
                emitNotifRef.current({
                  id: `news-${change.doc.id}`,
                  type: 'news',
                  title: 'Kamikaze FC News',
                  body: String(d.title),
                  tab: 'overview',
                });
              }
            }
          });
        }
        setNews(
          snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                title: String(d.title || ''),
                summary: String(d.summary || ''),
                imageUrl: isBannerUrl(d.imageUrl) ? d.imageUrl : '',
                createdAt: tsToIso(d.createdAt),
              };
            })
            .filter((item) => Boolean(item.imageUrl && item.title))
        );
      },
      () => setNews([])
    );

    const unsubVideos = onSnapshot(
      query(collection(db, 'trainingVideos'), orderBy('addedAt', 'desc'), limit(50)),
      (snap) => {
        setTrainingVideos(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title || ''),
              url: String(d.url || ''),
              category: d.category || 'Tactics',
              duration: String(d.duration || ''),
              coachNote: String(d.coachNote || ''),
              addedAt: tsToIso(d.addedAt),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'trainingVideos')
    );

    let matchesInitialized = false;
    const unsubMatches = onSnapshot(
      query(collection(db, 'matches'), orderBy('dateTime', 'asc'), limit(25)),
      (snap) => {
        if (!matchesInitialized) {
          matchesInitialized = true;
        } else {
          snap.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const d = change.doc.data();
              emitNotifRef.current({
                id: `match-${change.doc.id}`,
                type: 'match',
                title: `New Match vs ${String(d.opponent || 'Opponent')}`,
                body: `${String(d.venue || 'Check venue')} · Tap to RSVP`,
                tab: 'matches',
              });
            }
          });
        }
        setRawMatches(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              opponent: String(d.opponent || ''),
              dateTime: String(d.dateTime || ''),
              venue: String(d.venue || ''),
              competition: String(d.competition || ''),
              kitColor: String(d.kitColor || ''),
              callUpNote: String(d.callUpNote || ''),
              createdAt: tsToIso(d.createdAt),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'matches')
    );

    const unsubGroup = onSnapshot(
      query(collection(db, 'groupMessages'), orderBy('createdAt', 'desc'), limit(100)),
      (snap) => {
        const ordered = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              senderId: String(d.senderId || ''),
              senderName: String(d.senderName || 'Player'),
              senderRole: d.senderRole === 'manager' ? 'manager' : 'player',
              senderJersey: Number(d.senderJersey ?? 0),
              senderPhoto: isHttpUrl(d.senderAvatarUrl) ? d.senderAvatarUrl : undefined,
              tag: (d.tag as ChatTag) || 'General',
              text: String(d.text || ''),
              createdAt: tsToIso(d.createdAt),
            } as GroupChatMessage;
          })
          .reverse();
        setGroupMessages(ordered);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'groupMessages')
    );

    const privateQuery = isManager
      ? query(collection(db, 'privateMessages'), limit(200))
      : query(collection(db, 'privateMessages'), where('playerId', '==', uid), limit(200));

    const unsubPrivate = onSnapshot(
      privateQuery,
      (snap) => {
        const msgs: ChatMessage[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              playerId: String(d.playerId || ''),
              senderId: String(d.senderId || ''),
              senderRole: d.senderRole === 'manager' ? 'manager' : 'player',
              tag: (d.tag as ChatTag) || 'General',
              text: String(d.text || ''),
              createdAt: tsToIso(d.createdAt),
              readByManager: Boolean(d.readByManager),
              readByPlayer: Boolean(d.readByPlayer),
            } as ChatMessage;
          })
          .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        setPrivateMessages(msgs);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'privateMessages')
    );

    const unsubDirectSent = onSnapshot(
      query(collection(db, 'directMessages'), where('senderId', '==', uid), limit(150)),
      (snap) => {
        setSentDirectMessages(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              threadId: String(d.threadId || ''),
              senderId: String(d.senderId || ''),
              recipientId: String(d.recipientId || ''),
              senderName: String(d.senderName || 'Player'),
              senderRole: d.senderRole === 'manager' ? 'manager' : 'player',
              senderJersey: Number(d.senderJersey ?? 0),
              text: String(d.text || ''),
              createdAt: tsToIso(d.createdAt),
              readByRecipient: Boolean(d.readByRecipient),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'directMessages')
    );

    const unsubDirectReceived = onSnapshot(
      query(collection(db, 'directMessages'), where('recipientId', '==', uid), limit(150)),
      (snap) => {
        setReceivedDirectMessages(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              threadId: String(d.threadId || ''),
              senderId: String(d.senderId || ''),
              recipientId: String(d.recipientId || ''),
              senderName: String(d.senderName || 'Player'),
              senderRole: d.senderRole === 'manager' ? 'manager' : 'player',
              senderJersey: Number(d.senderJersey ?? 0),
              text: String(d.text || ''),
              createdAt: tsToIso(d.createdAt),
              readByRecipient: Boolean(d.readByRecipient),
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'directMessages')
    );

    const unsubPlayerStats = onSnapshot(
      query(collection(db, 'playerStats'), limit(100)),
      (snap) => {
        const next: Record<string, PlayerStatRecord> = {};
        snap.docs.forEach((docSnap) => {
          const d = docSnap.data();
          next[docSnap.id] = {
            playerId: String(d.playerId || docSnap.id),
            goals: Number(d.goals ?? 0),
            assists: Number(d.assists ?? 0),
            motm: Number(d.motm ?? 0),
            rating: Number(d.rating ?? 7.0),
            imageUrl: isBannerUrl(d.imageUrl) ? d.imageUrl : undefined,
            updatedAt: tsToIso(d.updatedAt),
          };
        });
        setPlayerStatsMap(next);
      },
      () => setPlayerStatsMap({})
    );

    const unsubTrainingSessions = onSnapshot(
      query(collection(db, 'trainingSessions'), orderBy('dateTime', 'asc'), limit(25)),
      (snap) => {
        setRawTrainingSessions(
          snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              dateTime: String(d.dateTime || ''),
              venue: String(d.venue || ''),
              focus: String(d.focus || ''),
              createdAt: tsToIso(d.createdAt),
            };
          })
        );
      },
      () => setRawTrainingSessions([])
    );

    const finesQuery = isManager
      ? query(collection(db, 'fines'), limit(200))
      : query(collection(db, 'fines'), where('playerId', '==', uid), limit(100));

    const unsubFines = onSnapshot(
      finesQuery,
      (snap) => {
        const list: FineRecord[] = snap.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              playerId: String(d.playerId || ''),
              playerName: String(d.playerName || 'Player'),
              amount: Number(d.amount ?? 0),
              reason: String(d.reason || ''),
              status: (d.status === 'paid' ? 'paid' : 'pending') as FineStatus,
              createdAt: tsToIso(d.createdAt),
              updatedAt: tsToIso(d.updatedAt),
            };
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setFines(list);
      },
      () => setFines([])
    );

    return () => {
      unsubPlayers();
      unsubAllPrivate?.();
      unsubRegConfig?.();
      unsubRules();
      unsubFormation();
      unsubBanner();
      unsubNews();
      unsubVideos();
      unsubMatches();
      unsubGroup();
      unsubPrivate();
      unsubDirectSent();
      unsubDirectReceived();
      unsubPlayerStats();
      unsubTrainingSessions();
      unsubFines();
    };
  }, [authReady, uid, isApproved, isManager]);

  const directMessages = useMemo<DirectMessage[]>(() => {
    const map = new Map<string, DirectMessage>();
    sentDirectMessages.forEach((m) => map.set(m.id, m));
    receivedDirectMessages.forEach((m) => map.set(m.id, m));
    return Array.from(map.values()).sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }, [sentDirectMessages, receivedDirectMessages]);

  // 4. Load RSVPs for matches (one-time getDocs per match list update; refreshed on RSVP submit)
  const loadRsvpsForMatch = useCallback(async (matchId: string) => {
    try {
      const snap = await getDocs(
        query(collection(db, 'matches', matchId, 'rsvps'), limit(100))
      );
      const map: Record<string, MatchRsvp> = {};
      snap.docs.forEach((docSnap) => {
        const d = docSnap.data();
        map[docSnap.id] = {
          status: (d.status as RsvpStatus) || 'going',
          note: String(d.note || ''),
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      setMatchRsvps((prev) => ({ ...prev, [matchId]: map }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, `matches/${matchId}/rsvps`);
    }
  }, []);

  useEffect(() => {
    if (!isApproved || rawMatches.length === 0) return;
    rawMatches.forEach((m) => {
      void loadRsvpsForMatch(m.id);
    });
  }, [isApproved, rawMatches, loadRsvpsForMatch]);

  const matches = useMemo<MatchCallUp[]>(
    () =>
      rawMatches.map((m) => ({
        ...m,
        rsvps: matchRsvps[m.id] || {},
      })),
    [rawMatches, matchRsvps]
  );

  // Real-time RSVPs listener for training sessions so Admin immediately sees who tapped IN / OUT
  const loadRsvpsForTrainingSession = useCallback(async (sessionId: string) => {
    try {
      const snap = await getDocs(
        query(collection(db, 'trainingSessions', sessionId, 'rsvps'), limit(100))
      );
      const map: Record<string, TrainingRsvp> = {};
      snap.docs.forEach((docSnap) => {
        const d = docSnap.data();
        map[docSnap.id] = {
          userId: String(d.userId || docSnap.id),
          status: (d.status === 'out' ? 'out' : 'in') as TrainingAttendanceStatus,
          updatedAt: tsToIso(d.updatedAt),
        };
      });
      setTrainingRsvps((prev) => ({ ...prev, [sessionId]: map }));
    } catch {
      // Ignore until Firestore rules are published
    }
  }, []);

  useEffect(() => {
    if (!isApproved || rawTrainingSessions.length === 0) return;
    const unsubs = rawTrainingSessions.map((s) =>
      onSnapshot(
        query(collection(db, 'trainingSessions', s.id, 'rsvps'), limit(100)),
        (snap) => {
          const map: Record<string, TrainingRsvp> = {};
          snap.docs.forEach((docSnap) => {
            const d = docSnap.data();
            map[docSnap.id] = {
              userId: String(d.userId || docSnap.id),
              status: (d.status === 'out' ? 'out' : 'in') as TrainingAttendanceStatus,
              updatedAt: tsToIso(d.updatedAt),
            };
          });
          setTrainingRsvps((prev) => ({ ...prev, [s.id]: map }));
        },
        () => {
          // Ignore permission errors before rules publish
        }
      )
    );
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isApproved, rawTrainingSessions]);

  const trainingSessions = useMemo<TrainingSession[]>(
    () =>
      rawTrainingSessions.map((s) => ({
        ...s,
        rsvps: trainingRsvps[s.id] || {},
      })),
    [rawTrainingSessions, trainingRsvps]
  );

  // Automatic 7-minute training alarm scheduler for players when training time arrives
  useEffect(() => {
    if (!uid || !isApproved || isManager || isTestAlarm || trainingSessions.length === 0) return;

    const checkAlarms = () => {
      const now = Date.now();
      const windowMs = TRAINING_ALARM_DURATION_SEC * 1000;
      const due = trainingSessions.find((s) => {
        const startMs = new Date(s.dateTime).getTime();
        if (Number.isNaN(startMs)) return false;
        if (now < startMs || now >= startMs + windowMs) return false;
        if (s.rsvps[uid]) return false;
        if (isAlarmDoneForSession(uid, s.id)) return false;
        return true;
      });

      if (due) {
        setActiveAlarmSession((curr) => {
          if (curr?.id === due.id) return curr;
          void showPhoneNotification({
            title: 'TRAINING TIME! Alarm Active',
            body: `${due.venue} — Tap IN or OUT to stop the 7-minute alarm.`,
            tab: 'training',
            tag: `kkfc-alarm-${due.id}`,
          });
          return due;
        });
      }
    };

    checkAlarms();
    const id = window.setInterval(checkAlarms, 5000);
    return () => window.clearInterval(id);
  }, [uid, isApproved, isManager, isTestAlarm, trainingSessions]);

  // Merge isolated private contact info (email + phone) into visible MemberProfiles
  const mergedMembers = useMemo<MemberProfile[]>(() => {
    const withPii = players.map((p) => {
      const pii = privateInfoMap[p.id];
      return {
        ...p,
        email: pii?.email || p.email,
        phone: pii?.phone || p.phone,
      };
    });
    if (isManager && uid) {
      const hasMgr = withPii.some((m) => m.id === uid);
      if (!hasMgr) {
        withPii.unshift({
          id: uid,
          email: userEmail,
          phone: privateInfoMap[uid]?.phone || '',
          role: 'manager',
          status: 'approved',
          name: ownPlayerDoc?.name || firebaseUser?.displayName || 'Club Manager',
          age: ownPlayerDoc?.age || 31,
          jerseyNumber: ownPlayerDoc?.jerseyNumber ?? 0,
          position: 'Head Coach / Manager',
          positionGroup: 'MID',
          photoDataUrl:
            ownPlayerDoc?.photoDataUrl ||
            (isHttpUrl(firebaseUser?.photoURL) ? firebaseUser.photoURL : undefined),
          joinedAt: ownPlayerDoc?.joinedAt || new Date().toISOString(),
          rulesAcknowledged: true,
        });
      }
    }
    return withPii;
  }, [players, privateInfoMap, isManager, uid, userEmail, ownPlayerDoc, firebaseUser]);

  const currentUser = useMemo<MemberProfile | null>(() => {
    if (!uid) return null;
    if (isManager) {
      const found = mergedMembers.find((m) => m.id === uid);
      if (found) return { ...found, role: 'manager', status: 'approved' };
    }
    if (!ownPlayerDoc) return null;
    const pii = privateInfoMap[uid];
    return {
      ...ownPlayerDoc,
      email: pii?.email || userEmail,
      phone: pii?.phone || ownPlayerDoc.phone,
    };
  }, [uid, isManager, mergedMembers, ownPlayerDoc, privateInfoMap, userEmail]);

  const pendingCount = useMemo(
    () => mergedMembers.filter((m) => m.role === 'player' && m.status === 'pending').length,
    [mergedMembers]
  );

  const unreadChatCount = useMemo(() => {
    if (!currentUser) return 0;
    if (isManager) {
      return privateMessages.filter((m) => m.senderRole === 'player' && !m.readByManager).length;
    }
    return privateMessages.filter(
      (m) => m.playerId === currentUser.id && m.senderRole === 'manager' && !m.readByPlayer
    ).length;
  }, [privateMessages, currentUser, isManager]);

  const unreadDirectCount = useMemo(() => {
    if (!uid) return 0;
    return receivedDirectMessages.filter((m) => !m.readByRecipient).length;
  }, [receivedDirectMessages, uid]);

  const unreadGroupCount = useMemo(() => {
    if (!uid || activeTab === 'group-chat' || !groupLastReadMs) return 0;
    return groupMessages.filter(
      (m) => m.senderId !== uid && new Date(m.createdAt).getTime() > groupLastReadMs
    ).length;
  }, [groupMessages, uid, activeTab, groupLastReadMs]);

  useEffect(() => {
    if (!uid || activeTab !== 'group-chat') return;
    const now = Date.now();
    setGroupLastReadMs(now);
    try {
      window.localStorage.setItem(`kkfc_group_last_read_${uid}`, String(now));
    } catch {
      // Ignore storage quota issues
    }
  }, [uid, activeTab, groupMessages.length]);

  const myPendingFineAmount = useMemo(() => {
    if (!uid) return 0;
    return fines
      .filter((f) => f.status === 'pending' && (isManager || f.playerId === uid))
      .reduce((sum, f) => sum + f.amount, 0);
  }, [fines, uid, isManager]);

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const showErrorBanner = (msg: string) => {
    setActionError(msg);
    window.setTimeout(() => setActionError(null), 3500);
  };

  // --- Auth actions (Pure Email + Password on kamikaze-fc) ---
  const mapAuthError = (error: unknown, fallback: string): string => {
    const code = (error as { code?: string })?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Incorrect email or password.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'This email is already registered. Please sign in instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters.';
    }
    if (code === 'auth/invalid-email') {
      return 'Enter a valid email address.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts. Please wait a minute and try again.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is disabled in Firebase Console.';
    }
    if (code === 'auth/requires-recent-login') {
      return 'Please sign out and sign in again before changing your password.';
    }
    return fallback;
  };

  const handleAdminSignIn = async (email: string, password: string) => {
    setAuthError(null);
    let cred;
    try {
      cred = await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      throw new Error(mapAuthError(error, 'Could not sign in as Admin.'));
    }
    try {
      const adminSnap = await getDoc(doc(db, 'admins', cred.user.uid));
      if (!adminSnap.exists()) {
        await signOut(auth);
        throw new Error('Access denied: This account is not the club Admin.');
      }
      setIsListedAdmin(true);
      setAdminCheckLoaded(true);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('Access denied')) {
        throw error;
      }
      await signOut(auth);
      throw new Error('Could not verify Admin permissions. Make sure Firestore rules are published.');
    }
  };

  const handleUpdateAdminPassword = async (newPassword: string) => {
    const activeUser = auth.currentUser;
    if (!activeUser || !isManager) return;
    try {
      await updatePassword(activeUser, newPassword);
    } catch (error) {
      throw new Error(mapAuthError(error, 'Could not update password.'));
    }
  };

  const handlePlayerSignIn = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      throw new Error(mapAuthError(error, 'Could not sign in.'));
    }
  };

  const handleCompleteRegistration = useCallback(
    async (payload: PlayerProfileCompletionPayload) => {
      const activeUser = auth.currentUser;
      if (!activeUser) return;
      const batch = writeBatch(db);
      const playerData: Record<string, unknown> = {
        id: activeUser.uid,
        name: payload.name,
        age: payload.age,
        jerseyNumber: payload.jerseyNumber,
        position: payload.position,
        positionGroup: payload.positionGroup,
        status: 'pending',
        role: 'player',
        rulesAcknowledged: false,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (isAvatarUrl(payload.photoDataUrl)) {
        playerData.avatarUrl = payload.photoDataUrl;
      }
      const privateData: Record<string, unknown> = {
        uid: activeUser.uid,
        email: (activeUser.email || '').trim().toLowerCase(),
        phone: payload.phone,
        updatedAt: serverTimestamp(),
      };
      if (payload.joinCode) {
        privateData.joinCode = payload.joinCode;
      }
      batch.set(doc(db, 'players', activeUser.uid), playerData);
      batch.set(doc(db, 'playerPrivate', activeUser.uid), privateData);
      try {
        await batch.commit();
      } catch (error) {
        const code = (error as { code?: string })?.code;
        if (code === 'permission-denied') {
          throw new Error(
            'Invalid Club Invite Code. Ask your Admin for the correct code.'
          );
        }
        handleFirestoreError(error, OperationType.WRITE, `players/${activeUser.uid}`);
      }
    },
    []
  );

  const handlePlayerRegister = async (payload: PlayerRegisterPayload) => {
    setAuthError(null);
    let cred;
    try {
      cred = await createUserWithEmailAndPassword(auth, payload.email, payload.password);
    } catch (error) {
      throw new Error(mapAuthError(error, 'Could not create player account.'));
    }

    try {
      await handleCompleteRegistration({
        name: payload.name,
        phone: payload.phone,
        age: payload.age,
        jerseyNumber: payload.jerseyNumber,
        position: payload.position,
        positionGroup: payload.positionGroup,
        joinCode: payload.joinCode,
        photoDataUrl: payload.photoDataUrl,
      });
    } catch (error) {
      // Remove orphan auth account when Invite Code is rejected
      try {
        await deleteUser(cred.user);
      } catch {
        await signOut(auth);
      }
      throw error instanceof Error
        ? error
        : new Error('Invalid Club Invite Code. Ask your Admin for the correct code.');
    }
  };

  const handleSaveBanner = async (imageUrl: string) => {
    if (!isManager) return;
    if (!isBannerUrl(imageUrl)) {
      throw new Error('Banner image is too large.');
    }
    try {
      await setDoc(doc(db, 'clubMeta', 'banner'), {
        imageUrl,
        caption: CLUB_NAME,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not save team banner.');
      handleFirestoreError(error, OperationType.WRITE, 'clubMeta/banner');
    }
  };

  const handleResetBanner = async () => {
    if (!isManager) return;
    try {
      await deleteDoc(doc(db, 'clubMeta', 'banner'));
    } catch (error) {
      showErrorBanner('Could not reset team banner.');
      handleFirestoreError(error, OperationType.DELETE, 'clubMeta/banner');
    }
  };

  const handleAddNews = async (payload: { title: string; summary: string; imageUrl: string }) => {
    if (!isManager) return;
    if (!isBannerUrl(payload.imageUrl)) {
      throw new Error('News banner image is too large.');
    }
    try {
      await addDoc(collection(db, 'news'), {
        title: payload.title.trim().slice(0, 100),
        summary: payload.summary.trim().slice(0, 800),
        imageUrl: payload.imageUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not publish news banner.');
      handleFirestoreError(error, OperationType.CREATE, 'news');
    }
  };

  const handleUpdateNews = async (
    newsId: string,
    payload: { title: string; summary: string; imageUrl: string }
  ) => {
    if (!isManager) return;
    if (!isBannerUrl(payload.imageUrl)) {
      throw new Error('News banner image is too large.');
    }
    try {
      await updateDoc(doc(db, 'news', newsId), {
        title: payload.title.trim().slice(0, 100),
        summary: payload.summary.trim().slice(0, 800),
        imageUrl: payload.imageUrl,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not update news banner.');
      handleFirestoreError(error, OperationType.UPDATE, `news/${newsId}`);
    }
  };

  const handleDeleteNews = async (newsId: string) => {
    if (!isManager) return;
    try {
      await deleteDoc(doc(db, 'news', newsId));
    } catch (error) {
      showErrorBanner('Could not delete news banner.');
      handleFirestoreError(error, OperationType.DELETE, `news/${newsId}`);
    }
  };

  const handleMessageTeammate = (member: MemberProfile) => {
    if (member.role === 'manager' && !isManager) {
      setActiveTab('chat');
      return;
    }
    setDirectPeerTarget(member.id);
    setActiveTab('direct-chat');
  };

  const handleEnablePhoneNotifications = async () => {
    const result = await requestPhoneNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      void showPhoneNotification({
        title: 'Kamikaze FC Alerts Enabled',
        body: 'You will now receive alerts for club news & match updates.',
        tab: 'overview',
        tag: 'kkfc-welcome',
      });
    }
  };

  const handleTestNotification = async () => {
    const ok = await showPhoneNotification({
      title: 'Kamikaze FC Test Alert',
      body: 'Phone notifications are working properly!',
      tab: 'overview',
      tag: 'kkfc-test',
    });
    if (soundEnabled) playNotificationChime();
    if (!ok) {
      showErrorBanner('Enable browser notifications in phone settings.');
    }
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (uid) saveSoundEnabled(uid, next);
      return next;
    });
  };

  const handleOpenNotification = (item: AppNotification) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === item.id ? { ...n, read: true } : n));
      if (uid) saveStoredNotifications(uid, next);
      return next;
    });
    setActiveToast(null);
    setActiveTab(item.tab);
    if (item.tab === 'direct-chat' && item.targetId) {
      setDirectPeerTarget(item.targetId);
    } else if (item.tab === 'chat' && item.targetId) {
      setChatPlayerTarget(item.targetId);
    }
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      if (uid) saveStoredNotifications(uid, next);
      return next;
    });
  };

  const handleClearNotifications = () => {
    setNotifications([]);
    if (uid) saveStoredNotifications(uid, []);
  };

  const handleSaveRegistrationCode = async (code: string, enabled: boolean) => {
    if (!isManager) return;
    const batch = writeBatch(db);
    batch.set(doc(db, 'clubMeta', 'registration'), {
      code: code.trim(),
      enabled,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'clubMeta', 'registrationStatus'), {
      required: enabled,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (error) {
      showErrorBanner('Could not save club code.');
      handleFirestoreError(error, OperationType.WRITE, 'clubMeta/registration');
    }
  };

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    setProfileModalTarget(null);
    await signOut(auth);
  };

  // --- Starter data (explicit user click, <= 9 docs, once) ---
  const handleLoadStarterData = async () => {
    if (!isManager || seeding) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      const starterRules = [
        ['01', 'Arrival & Punctuality', 'Report at least 30 minutes before kickoff and 15 minutes before training.'],
        ['02', 'Match Call-Up RSVP', 'Confirm Going, Maybe, or Out at least 24 hours before kickoff.'],
        ['03', 'Official Kit', 'Wear the full KKFC midnight-navy kit, shin guards, and proper boots.'],
        ['04', 'Team Respect', 'Respect teammates, referees, and coaching decisions at all times.'],
        ['05', 'Fitness & Injuries', 'Report injuries immediately using the Fitness tag in private chat.'],
        ['06', 'Privacy', 'Do not share squad formations or tactical plans outside the club portal.'],
      ];
      starterRules.forEach(([num, title, desc], i) => {
        batch.set(doc(db, 'rules', `rule-${i + 1}`), {
          number: num,
          title,
          description: desc,
          updatedAt: serverTimestamp(),
        });
      });
      batch.set(doc(db, 'clubMeta', 'formation'), {
        activeFormation: '2-2-1',
        slots: FORMATION_PRESETS['2-2-1'].map((s) => ({ ...s, playerId: null })),
        tacticalNotes: 'Compact shape out of possession and quick counter through wide channels.',
        updatedAt: serverTimestamp(),
      });
      const nextKickoff = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000);
      nextKickoff.setHours(19, 30, 0, 0);
      batch.set(doc(db, 'matches', 'match-starter-1'), {
        opponent: 'Ironworks United',
        dateTime: nextKickoff.toISOString(),
        venue: 'Central Floodlit Ground — Pitch 2',
        competition: 'Club Friendly',
        kitColor: 'Midnight Navy & White',
        callUpNote: 'Full warm-up starts 30 minutes before kickoff.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'trainingVideos', 'vid-starter-1'), {
        title: 'Compact 4-3-3 Pressing Triggers',
        url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        category: 'Tactics',
        duration: '08:42',
        coachNote: 'Watch how the striker curves the run to force play wide.',
        addedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      showErrorBanner('Could not load starter data.');
      handleFirestoreError(error, OperationType.WRITE, 'starter-seed');
    } finally {
      setSeeding(false);
    }
  };

  // --- Squad actions ---
  const handleUpdateMemberStatus = async (memberId: string, status: 'approved' | 'rejected') => {
    if (!isManager) return;
    try {
      await updateDoc(doc(db, 'players', memberId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not update player status.');
      handleFirestoreError(error, OperationType.UPDATE, `players/${memberId}`);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!isManager) return;
    const batch = writeBatch(db);
    batch.delete(doc(db, 'players', memberId));
    batch.delete(doc(db, 'playerPrivate', memberId));
    try {
      await batch.commit();
    } catch (error) {
      showErrorBanner('Could not remove player.');
      handleFirestoreError(error, OperationType.DELETE, `players/${memberId}`);
    }
  };

  const handleSaveProfile = async (updates: {
    name: string;
    age: number;
    jerseyNumber: number;
    position: string;
    positionGroup: PositionGroup;
    phone?: string;
    photoDataUrl?: string;
  }) => {
    if (!profileModalTarget || !uid) return;
    const targetId = profileModalTarget.id;
    const batch = writeBatch(db);

    const profileExists = players.some((p) => p.id === targetId) || (targetId === uid && Boolean(ownPlayerDoc));
    const avatarUrl = isAvatarUrl(updates.photoDataUrl) ? updates.photoDataUrl : undefined;

    if (profileExists) {
      const patch: Record<string, unknown> = {
        name: updates.name,
        age: updates.age,
        jerseyNumber: updates.jerseyNumber,
        position: updates.position,
        positionGroup: updates.positionGroup,
        avatarUrl: avatarUrl ?? deleteField(),
        updatedAt: serverTimestamp(),
      };
      batch.update(doc(db, 'players', targetId), patch);
    } else if (isManager && targetId === uid) {
      const docPayload: Record<string, unknown> = {
        id: uid,
        name: updates.name,
        age: updates.age,
        jerseyNumber: updates.jerseyNumber,
        position: 'Head Coach / Manager',
        positionGroup: 'MID',
        status: 'approved',
        role: 'manager',
        rulesAcknowledged: true,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (avatarUrl) docPayload.avatarUrl = avatarUrl;
      batch.set(doc(db, 'players', uid), docPayload);
    }

    if (updates.phone) {
      const targetEmail =
        privateInfoMap[targetId]?.email ||
        profileModalTarget.email ||
        (targetId === uid ? userEmail : '');
      if (targetEmail) {
        if (privateInfoMap[targetId]) {
          batch.update(doc(db, 'playerPrivate', targetId), {
            email: targetEmail.trim().toLowerCase(),
            phone: updates.phone.trim(),
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(doc(db, 'playerPrivate', targetId), {
            uid: targetId,
            email: targetEmail.trim().toLowerCase(),
            phone: updates.phone.trim(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    try {
      await batch.commit();
      setProfileModalTarget(null);
    } catch (error) {
      showErrorBanner('Could not save profile.');
      handleFirestoreError(error, OperationType.WRITE, `players/${targetId}`);
    }
  };

  // --- Group chat ---
  const handleSendGroupMessage = async (tag: ChatTag, text: string) => {
    if (!currentUser || !uid) return;
    const payload: Record<string, unknown> = {
      senderId: uid,
      senderName: currentUser.name.slice(0, 60),
      senderRole: isManager ? 'manager' : 'player',
      senderJersey: currentUser.jerseyNumber,
      tag,
      text: text.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    };
    if (isHttpUrl(currentUser.photoDataUrl)) {
      payload.senderAvatarUrl = currentUser.photoDataUrl;
    }
    try {
      await addDoc(collection(db, 'groupMessages'), payload);
    } catch (error) {
      showErrorBanner('Could not send message.');
      handleFirestoreError(error, OperationType.CREATE, 'groupMessages');
    }
  };

  const handleDeleteGroupMessage = async (msgId: string) => {
    try {
      await deleteDoc(doc(db, 'groupMessages', msgId));
    } catch (error) {
      showErrorBanner('Could not delete message.');
      handleFirestoreError(error, OperationType.DELETE, `groupMessages/${msgId}`);
    }
  };

  // --- Rules ---
  const handleAcknowledgeRules = async () => {
    if (!uid || !ownPlayerDoc) return;
    try {
      await updateDoc(doc(db, 'players', uid), {
        rulesAcknowledged: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `players/${uid}`);
    }
  };

  const handleAddRule = async (title: string, description: string) => {
    if (!isManager) return;
    try {
      await addDoc(collection(db, 'rules'), {
        number: String(rules.length + 1).padStart(2, '0'),
        title: title.trim().slice(0, 100),
        description: description.trim().slice(0, 600),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not add rule.');
      handleFirestoreError(error, OperationType.CREATE, 'rules');
    }
  };

  const handleUpdateRule = async (ruleId: string, title: string, description: string) => {
    if (!isManager) return;
    try {
      await updateDoc(doc(db, 'rules', ruleId), {
        title: title.trim().slice(0, 100),
        description: description.trim().slice(0, 600),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not update rule.');
      handleFirestoreError(error, OperationType.UPDATE, `rules/${ruleId}`);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    if (!isManager) return;
    try {
      await deleteDoc(doc(db, 'rules', ruleId));
    } catch (error) {
      showErrorBanner('Could not delete rule.');
      handleFirestoreError(error, OperationType.DELETE, `rules/${ruleId}`);
    }
  };

  // --- Formation ---
  const handleSaveFormation = async (next: FormationState) => {
    if (!isManager) return;
    try {
      await setDoc(doc(db, 'clubMeta', 'formation'), {
        activeFormation: next.activeFormation,
        slots: next.slots.slice(0, 11),
        tacticalNotes: next.tacticalNotes.slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not save formation.');
      handleFirestoreError(error, OperationType.WRITE, 'clubMeta/formation');
    }
  };

  // --- Training videos ---
  const handleAddVideo = async (payload: Omit<TrainingVideo, 'id' | 'addedAt'>) => {
    if (!isManager) return;
    try {
      await addDoc(collection(db, 'trainingVideos'), {
        title: payload.title.trim().slice(0, 120),
        url: payload.url.trim().slice(0, 500),
        category: payload.category,
        duration: payload.duration.trim().slice(0, 20),
        coachNote: payload.coachNote.trim().slice(0, 400),
        addedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not add video.');
      handleFirestoreError(error, OperationType.CREATE, 'trainingVideos');
    }
  };

  const handleUpdateVideo = async (
    videoId: string,
    payload: Omit<TrainingVideo, 'id' | 'addedAt'>
  ) => {
    if (!isManager) return;
    try {
      await updateDoc(doc(db, 'trainingVideos', videoId), {
        title: payload.title.trim().slice(0, 120),
        url: payload.url.trim().slice(0, 500),
        category: payload.category,
        duration: payload.duration.trim().slice(0, 20),
        coachNote: payload.coachNote.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not update video.');
      handleFirestoreError(error, OperationType.UPDATE, `trainingVideos/${videoId}`);
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!isManager) return;
    try {
      await deleteDoc(doc(db, 'trainingVideos', videoId));
    } catch (error) {
      showErrorBanner('Could not delete video.');
      handleFirestoreError(error, OperationType.DELETE, `trainingVideos/${videoId}`);
    }
  };

  // --- Training sessions & IN/OUT ---
  const handleAddTrainingSession = async (payload: {
    dateTime: string;
    venue: string;
    focus: string;
  }) => {
    if (!isManager) return;
    try {
      await addDoc(collection(db, 'trainingSessions'), {
        dateTime: payload.dateTime.slice(0, 40),
        venue: payload.venue.trim().slice(0, 140),
        focus: payload.focus.trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not add training date.');
      handleFirestoreError(error, OperationType.CREATE, 'trainingSessions');
    }
  };

  const handleUpdateTrainingSession = async (
    sessionId: string,
    payload: { dateTime: string; venue: string; focus: string }
  ) => {
    if (!isManager) return;
    try {
      await updateDoc(doc(db, 'trainingSessions', sessionId), {
        dateTime: payload.dateTime.slice(0, 40),
        venue: payload.venue.trim().slice(0, 140),
        focus: payload.focus.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not update training date.');
      handleFirestoreError(error, OperationType.UPDATE, `trainingSessions/${sessionId}`);
    }
  };

  const handleDeleteTrainingSession = async (sessionId: string) => {
    if (!isManager) return;
    try {
      await deleteDoc(doc(db, 'trainingSessions', sessionId));
    } catch (error) {
      showErrorBanner('Could not delete training date.');
      handleFirestoreError(error, OperationType.DELETE, `trainingSessions/${sessionId}`);
    }
  };

  const handleTrainingRsvp = async (sessionId: string, status: TrainingAttendanceStatus) => {
    if (!uid) return;
    try {
      await setDoc(doc(db, 'trainingSessions', sessionId, 'rsvps', uid), {
        userId: uid,
        status,
        updatedAt: serverTimestamp(),
      });
      await loadRsvpsForTrainingSession(sessionId);
    } catch (error) {
      showErrorBanner('Could not update training attendance.');
      handleFirestoreError(error, OperationType.WRITE, `trainingSessions/${sessionId}/rsvps/${uid}`);
    }
  };

  // --- Player stats ---
  const handleSavePlayerStat = async (
    playerId: string,
    payload: {
      goals: number;
      assists: number;
      motm: number;
      rating: number;
      imageUrl?: string | null;
    }
  ) => {
    if (!isManager) return;
    const exists = Boolean(playerStatsMap[playerId]);
    try {
      if (exists) {
        const patch: Record<string, unknown> = {
          goals: Math.max(0, Math.min(999, Math.round(payload.goals))),
          assists: Math.max(0, Math.min(999, Math.round(payload.assists))),
          motm: Math.max(0, Math.min(999, Math.round(payload.motm))),
          rating: Math.max(0, Math.min(10, Number(payload.rating.toFixed(1)))),
          updatedAt: serverTimestamp(),
        };
        if (payload.imageUrl === null) {
          patch.imageUrl = deleteField();
        } else if (payload.imageUrl && isBannerUrl(payload.imageUrl)) {
          patch.imageUrl = payload.imageUrl;
        }
        await updateDoc(doc(db, 'playerStats', playerId), patch);
      } else {
        const docData: Record<string, unknown> = {
          playerId,
          goals: Math.max(0, Math.min(999, Math.round(payload.goals))),
          assists: Math.max(0, Math.min(999, Math.round(payload.assists))),
          motm: Math.max(0, Math.min(999, Math.round(payload.motm))),
          rating: Math.max(0, Math.min(10, Number(payload.rating.toFixed(1)))),
          updatedAt: serverTimestamp(),
        };
        if (payload.imageUrl && isBannerUrl(payload.imageUrl)) {
          docData.imageUrl = payload.imageUrl;
        }
        await setDoc(doc(db, 'playerStats', playerId), docData);
      }
    } catch (error) {
      showErrorBanner('Could not save player stats.');
      handleFirestoreError(error, OperationType.WRITE, `playerStats/${playerId}`);
      throw error;
    }
  };

  // --- Player fines ---
  const handleAddFine = async (payload: {
    playerId: string;
    playerName: string;
    amount: number;
    reason: string;
    status: FineStatus;
  }) => {
    if (!isManager) return;
    try {
      await addDoc(collection(db, 'fines'), {
        playerId: payload.playerId,
        playerName: payload.playerName.trim().slice(0, 60),
        amount: Math.max(0, Math.min(1000000, payload.amount)),
        reason: payload.reason.trim().slice(0, 240),
        status: payload.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not add fine.');
      handleFirestoreError(error, OperationType.CREATE, 'fines');
      throw error;
    }
  };

  const handleUpdateFine = async (
    fineId: string,
    payload: {
      playerId: string;
      playerName: string;
      amount: number;
      reason: string;
      status: FineStatus;
    }
  ) => {
    if (!isManager) return;
    try {
      await updateDoc(doc(db, 'fines', fineId), {
        playerId: payload.playerId,
        playerName: payload.playerName.trim().slice(0, 60),
        amount: Math.max(0, Math.min(1000000, payload.amount)),
        reason: payload.reason.trim().slice(0, 240),
        status: payload.status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not update fine.');
      handleFirestoreError(error, OperationType.UPDATE, `fines/${fineId}`);
      throw error;
    }
  };

  const handleDeleteFine = async (fineId: string) => {
    if (!isManager) return;
    try {
      await deleteDoc(doc(db, 'fines', fineId));
    } catch (error) {
      showErrorBanner('Could not delete fine.');
      handleFirestoreError(error, OperationType.DELETE, `fines/${fineId}`);
    }
  };

  // --- Matches & RSVPs ---
  const handleRsvp = async (matchId: string, status: RsvpStatus, note?: string) => {
    if (!uid) return;
    const cleanNote = (note ?? matchRsvps[matchId]?.[uid]?.note ?? '').trim().slice(0, 160);
    try {
      await setDoc(doc(db, 'matches', matchId, 'rsvps', uid), {
        userId: uid,
        status,
        note: cleanNote,
        updatedAt: serverTimestamp(),
      });
      await loadRsvpsForMatch(matchId);
    } catch (error) {
      showErrorBanner('Could not save RSVP.');
      handleFirestoreError(error, OperationType.WRITE, `matches/${matchId}/rsvps/${uid}`);
    }
  };

  const handleAddMatch = async (payload: Omit<MatchCallUp, 'id' | 'rsvps' | 'createdAt'>) => {
    if (!isManager) return;
    try {
      await addDoc(collection(db, 'matches'), {
        opponent: payload.opponent.trim().slice(0, 80),
        dateTime: payload.dateTime.slice(0, 40),
        venue: payload.venue.trim().slice(0, 140),
        competition: payload.competition.trim().slice(0, 80),
        kitColor: payload.kitColor.trim().slice(0, 60),
        callUpNote: payload.callUpNote.trim().slice(0, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not create match.');
      handleFirestoreError(error, OperationType.CREATE, 'matches');
    }
  };

  const handleUpdateMatch = async (
    matchId: string,
    payload: Omit<MatchCallUp, 'id' | 'rsvps' | 'createdAt'>
  ) => {
    if (!isManager) return;
    try {
      await updateDoc(doc(db, 'matches', matchId), {
        opponent: payload.opponent.trim().slice(0, 80),
        dateTime: payload.dateTime.slice(0, 40),
        venue: payload.venue.trim().slice(0, 140),
        competition: payload.competition.trim().slice(0, 80),
        kitColor: payload.kitColor.trim().slice(0, 60),
        callUpNote: payload.callUpNote.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      showErrorBanner('Could not update match.');
      handleFirestoreError(error, OperationType.UPDATE, `matches/${matchId}`);
    }
  };

  const handleDeleteMatch = async (matchId: string) => {
    if (!isManager) return;
    try {
      await deleteDoc(doc(db, 'matches', matchId));
    } catch (error) {
      showErrorBanner('Could not delete match.');
      handleFirestoreError(error, OperationType.DELETE, `matches/${matchId}`);
    }
  };

  // --- Private 1-to-1 chat ---
  const handleSendMessage = async (playerId: string, tag: ChatTag, text: string) => {
    if (!uid) return;
    const threadPlayerId = isManager ? playerId : uid;
    try {
      await addDoc(collection(db, 'privateMessages'), {
        playerId: threadPlayerId,
        senderId: uid,
        senderRole: isManager ? 'manager' : 'player',
        tag,
        text: text.trim().slice(0, 600),
        createdAt: serverTimestamp(),
        readByManager: isManager,
        readByPlayer: !isManager,
      });
    } catch (error) {
      showErrorBanner('Could not send message.');
      handleFirestoreError(error, OperationType.CREATE, 'privateMessages');
    }
  };

  const handleMarkThreadRead = async (playerId: string) => {
    if (!uid) return;
    const unread = privateMessages.filter((m) =>
      m.playerId !== playerId
        ? false
        : isManager
        ? !m.readByManager
        : !m.readByPlayer
    );
    if (unread.length === 0) return;
    const batch = writeBatch(db);
    unread.slice(0, 50).forEach((m) => {
      batch.update(
        doc(db, 'privateMessages', m.id),
        isManager ? { readByManager: true } : { readByPlayer: true }
      );
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'privateMessages');
    }
  };

  const handleSendDirectMessage = async (recipient: MemberProfile, text: string) => {
    if (!currentUser || !uid || recipient.id === uid) return;
    const threadId = [uid, recipient.id].sort().join('_');
    try {
      await addDoc(collection(db, 'directMessages'), {
        threadId,
        senderId: uid,
        recipientId: recipient.id,
        senderName: currentUser.name.slice(0, 60),
        senderRole: isManager ? 'manager' : 'player',
        senderJersey: currentUser.jerseyNumber,
        text: text.trim().slice(0, 600),
        createdAt: serverTimestamp(),
        readByRecipient: false,
      });
    } catch (error) {
      showErrorBanner('Could not send direct message.');
      handleFirestoreError(error, OperationType.CREATE, 'directMessages');
    }
  };

  const handleMarkDirectThreadRead = async (peerId: string) => {
    if (!uid) return;
    const unread = receivedDirectMessages.filter(
      (m) => m.senderId === peerId && !m.readByRecipient
    );
    if (unread.length === 0) return;
    const batch = writeBatch(db);
    unread.slice(0, 50).forEach((m) => {
      batch.update(doc(db, 'directMessages', m.id), { readByRecipient: true });
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'directMessages');
    }
  };

  const handleDeleteDirectMessage = async (msgId: string) => {
    try {
      await deleteDoc(doc(db, 'directMessages', msgId));
    } catch (error) {
      showErrorBanner('Could not delete message.');
      handleFirestoreError(error, OperationType.DELETE, `directMessages/${msgId}`);
    }
  };

  const handleOpenChatWith = (playerId: string) => {
    setChatPlayerTarget(playerId);
    setActiveTab('chat');
  };

  const handleNavigate = (tab: NavTab) => {
    if (tab === 'group-chat' && uid) {
      const now = Date.now();
      setGroupLastReadMs(now);
      try {
        window.localStorage.setItem(`kkfc_group_last_read_${uid}`, String(now));
      } catch {
        // Ignore storage errors
      }
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  // --- Gate ---
  if (!authReady || !firebaseUser || needsRegistration || !currentUser || !isApproved) {
    return (
      <AuthGate
        firebaseUser={firebaseUser}
        authLoading={
          !authReady || Boolean(firebaseUser && (!adminCheckLoaded || !ownPlayerLoaded))
        }
        needsRegistration={needsRegistration}
        registrationCodeRequired={registrationCodeRequired}
        pendingMember={firebaseUser && ownPlayerDoc && !isApproved ? ownPlayerDoc : null}
        authError={authError}
        onAdminSignIn={handleAdminSignIn}
        onPlayerSignIn={handlePlayerSignIn}
        onPlayerRegister={handlePlayerRegister}
        onCompleteRegistration={handleCompleteRegistration}
        onSignOut={handleSignOut}
      />
    );
  }

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Home';
  const clubState: ClubState = {
    members: mergedMembers,
    rules,
    formation,
    trainingVideos,
    matches,
    messages: privateMessages,
  };
  const showStarterPrompt =
    isManager && rules.length === 0 && matches.length === 0 && trainingVideos.length === 0;

  return (
    <div className="flex min-h-screen bg-[#060D1F] text-[#F1F5F9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#18284B] lg:bg-[#081024]">
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          className="flex items-center gap-3 border-b border-[#18284B] px-5 py-4 text-left hover:bg-[#0B152D]"
        >
          <ClubCrest size="sm" />
          <div className="min-w-0">
            <p className="font-display text-xl font-extrabold leading-none tracking-wide text-[#F8FAFC]">
              {CLUB_NAME}
            </p>
            <p className="mt-0.5 text-[10px] font-medium tracking-widest text-[#C084FC]">
              {CLUB_CODE}
            </p>
          </div>
        </button>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Club navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const isGroupChat = item.id === 'group-chat';
            const count = isGroupChat
              ? unreadGroupCount
              : item.id === 'squad' && isManager
              ? pendingCount
              : item.id === 'direct-chat'
              ? unreadDirectCount
              : item.id === 'chat'
              ? unreadChatCount
              : 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap ${
                  active
                    ? 'bg-[#101E3D] text-white border border-[#A855F7]/35'
                    : 'text-[#94A3B8] hover:bg-[#0E1A35] hover:text-white border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#C084FC]' : ''}`} />
                  <span>{item.label}</span>
                </span>
                {count > 0 && isGroupChat ? (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white tabular-nums">
                    {count > 9 ? '9+' : count}
                  </span>
                ) : (
                  count > 0 && (
                    <span className="font-mono text-[11px] font-bold text-[#F87171] tabular-nums">
                      {count}
                    </span>
                  )
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#18284B] p-3 space-y-2.5">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={() => setProfileModalTarget(currentUser)}
            className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left hover:bg-[#0E1A35]"
          >
            <Avatar
              name={currentUser.name}
              photoDataUrl={currentUser.photoDataUrl}
              jerseyNumber={currentUser.jerseyNumber}
              size="xs"
              ring={isManager ? 'gold' : 'crimson'}
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F1F5F9]">{currentUser.name}</p>
              <p className="truncate text-[10px] text-[#94A3B8]">
                {isManager ? 'Admin' : `#${currentUser.jerseyNumber}`}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-2 text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-[#18284B] bg-[#081024]">
            <div className="flex items-center justify-between border-b border-[#18284B] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <ClubCrest size="sm" />
                <span className="font-display text-lg font-extrabold text-[#F8FAFC]">{CLUB_NAME}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 px-3 py-3 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const isGroupChat = item.id === 'group-chat';
                const count = isGroupChat
                  ? unreadGroupCount
                  : item.id === 'squad' && isManager
                  ? pendingCount
                  : item.id === 'direct-chat'
                  ? unreadDirectCount
                  : item.id === 'chat'
                  ? unreadChatCount
                  : 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium ${
                      active
                        ? 'bg-[#101E3D] text-white border border-[#A855F7]/35'
                        : 'text-[#94A3B8] hover:bg-[#0E1A35] hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#C084FC]' : ''}`} />
                      <span>{item.label}</span>
                    </span>
                    {count > 0 && isGroupChat ? (
                      <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white tabular-nums">
                        {count > 9 ? '9+' : count}
                      </span>
                    ) : (
                      count > 0 && (
                        <span className="font-mono text-[11px] font-bold text-[#F87171] tabular-nums">
                          {count}
                        </span>
                      )
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-[#18284B] p-3 space-y-2">
              <PWAInstallButton variant="sidebar" />
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 px-2 py-2 text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#18284B] bg-[#060D1F]/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#18284B] bg-[#0B152D] text-[#CBD5E1] lg:hidden shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
              {((isManager && pendingCount > 0) ||
                unreadGroupCount > 0 ||
                unreadDirectCount > 0 ||
                unreadChatCount > 0) && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EF4444] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {(() => {
                    const total =
                      (isManager ? pendingCount : 0) +
                      unreadGroupCount +
                      unreadDirectCount +
                      unreadChatCount;
                    return total > 9 ? '9+' : total;
                  })()}
                </span>
              )}
            </button>

            {activeTab !== 'overview' ? (
              <button
                type="button"
                onClick={() => handleNavigate('overview')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#060D1F] hover:bg-[#E2E8F0] whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Home
              </button>
            ) : (
              <span className="font-display text-xl font-bold text-[#F8FAFC] whitespace-nowrap">
                {CLUB_NAME}
              </span>
            )}

            {activeTab !== 'overview' && (
              <span className="truncate text-sm font-semibold text-[#F1F5F9] whitespace-nowrap">
                {activeNavLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <NotificationBell
              notifications={notifications}
              permission={notifPermission}
              soundEnabled={soundEnabled}
              onEnablePhoneNotifications={handleEnablePhoneNotifications}
              onTestNotification={handleTestNotification}
              onToggleSound={handleToggleSound}
              onOpenNotification={handleOpenNotification}
              onMarkAllRead={handleMarkAllNotificationsRead}
              onClearAll={handleClearNotifications}
            />
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg border border-[#1E315C] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#C42838] hover:text-[#FCA5A5] whitespace-nowrap shrink-0"
            >
              Sign Out
            </button>
          </div>
        </header>

        {activeToast && (
          <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:right-5 sm:w-84">
            <button
              type="button"
              onClick={() => handleOpenNotification(activeToast)}
              className="flex w-full items-start gap-3 rounded-xl border border-[#A855F7]/60 bg-[#0B152D]/95 p-3.5 text-left shadow-2xl backdrop-blur-md"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#A855F7]/20 text-[#C084FC]">
                <Bell className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-[#F8FAFC]">
                  {activeToast.title}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs text-[#CBD5E1]">{activeToast.body}</p>
              </div>
              <span
                role="button"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveToast(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.stopPropagation();
                    setActiveToast(null);
                  }
                }}
                className="p-0.5 text-[#94A3B8] hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        )}

        {unreadNotifCount > 0 && notifPermission === 'default' && (
          <div className="sr-only" aria-live="polite">
            {unreadNotifCount} unread notifications
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 lg:py-7">
          {actionError && (
            <p className="mb-4 rounded-lg border border-[#C42838]/40 bg-[#C42838]/10 px-4 py-2.5 text-xs text-[#FCA5A5]">
              {actionError}
            </p>
          )}

          {showStarterPrompt && activeTab === 'overview' && (
            <div className="mx-auto mb-4 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-xl border border-[#A855F7]/40 bg-[#0B152D] px-5 py-3.5">
              <p className="text-xs text-[#CBD5E1]">
                Load sample rules, match, formation, and training video to get started.
              </p>
              <button
                type="button"
                disabled={seeding}
                onClick={handleLoadStarterData}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#060D1F] hover:bg-[#E2E8F0] disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {seeding ? 'Loading...' : 'Load Starter Data'}
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <OverviewView
              currentUser={currentUser}
              isManager={isManager}
              state={clubState}
              groupMessageCount={groupMessages.length}
              unreadGroupCount={unreadGroupCount}
              trainingSessionCount={trainingSessions.length}
              myPendingFineAmount={myPendingFineAmount}
              bannerUrl={bannerUrl}
              news={news}
              onSaveBanner={handleSaveBanner}
              onResetBanner={handleResetBanner}
              onAddNews={handleAddNews}
              onUpdateNews={handleUpdateNews}
              onDeleteNews={handleDeleteNews}
              onNavigate={handleNavigate}
              onRsvp={(matchId, status) => handleRsvp(matchId, status)}
            />
          )}

          {activeTab === 'matches' && (
            <MatchesView
              currentUser={currentUser}
              isManager={isManager}
              members={mergedMembers}
              matches={matches}
              onRsvp={handleRsvp}
              onAddMatch={handleAddMatch}
              onUpdateMatch={handleUpdateMatch}
              onDeleteMatch={handleDeleteMatch}
            />
          )}

          {activeTab === 'group-chat' && (
            <GroupChatView
              currentUser={currentUser}
              isManager={isManager}
              messages={groupMessages.map((msg) => {
                const sender = mergedMembers.find((m) => m.id === msg.senderId);
                return sender?.photoDataUrl ? { ...msg, senderPhoto: sender.photoDataUrl } : msg;
              })}
              initialMentionText={groupMentionTarget}
              onClearMention={() => setGroupMentionTarget(null)}
              onRefresh={() => {}}
              onSend={handleSendGroupMessage}
              onDelete={handleDeleteGroupMessage}
            />
          )}

          {activeTab === 'direct-chat' && (
            <DirectChatView
              currentUser={currentUser}
              isManager={isManager}
              members={mergedMembers}
              messages={directMessages}
              initialSelectedPeerId={directPeerTarget}
              onClearSelectedPeer={() => setDirectPeerTarget(null)}
              onSendMessage={handleSendDirectMessage}
              onMarkThreadRead={handleMarkDirectThreadRead}
              onDeleteMessage={handleDeleteDirectMessage}
            />
          )}

          {activeTab === 'tactics' && (
            <FormationBoardView
              currentUser={currentUser}
              isManager={isManager}
              members={mergedMembers}
              formation={formation}
              onSaveFormation={handleSaveFormation}
            />
          )}

          {activeTab === 'training' && (
            <TrainingView
              currentUser={currentUser}
              isManager={isManager}
              members={mergedMembers}
              sessions={trainingSessions}
              videos={trainingVideos}
              onAddSession={handleAddTrainingSession}
              onUpdateSession={handleUpdateTrainingSession}
              onDeleteSession={handleDeleteTrainingSession}
              onTrainingRsvp={handleTrainingRsvp}
              onTestAlarm={
                isManager
                  ? (session) => {
                      unlockAlarmAudio();
                      setIsTestAlarm(true);
                      setActiveAlarmSession(session);
                    }
                  : undefined
              }
              onAddVideo={handleAddVideo}
              onUpdateVideo={handleUpdateVideo}
              onDeleteVideo={handleDeleteVideo}
            />
          )}

          {activeTab === 'player-stats' && (
            <PlayerStatsView
              currentUser={currentUser}
              isManager={isManager}
              members={mergedMembers}
              statsMap={playerStatsMap}
              onSavePlayerStat={handleSavePlayerStat}
            />
          )}

          {activeTab === 'fines' && (
            <FinesView
              currentUser={currentUser}
              isManager={isManager}
              members={mergedMembers}
              fines={fines}
              onAddFine={handleAddFine}
              onUpdateFine={handleUpdateFine}
              onDeleteFine={handleDeleteFine}
            />
          )}

          {activeTab === 'squad' && (
            <SquadView
              currentUser={currentUser}
              isManager={isManager}
              members={mergedMembers}
              registrationCode={registrationCode}
              registrationCodeEnabled={registrationCodeEnabled}
              adminEmail={userEmail}
              onSaveRegistrationCode={handleSaveRegistrationCode}
              onUpdateAdminPassword={handleUpdateAdminPassword}
              onApproveMember={(id) => handleUpdateMemberStatus(id, 'approved')}
              onRejectMember={(id) => handleUpdateMemberStatus(id, 'rejected')}
              onEditMember={(member) => setProfileModalTarget(member)}
              onRemoveMember={handleRemoveMember}
              onEditOwnProfile={() => setProfileModalTarget(currentUser)}
              onOpenChatWith={handleOpenChatWith}
              onMessageTeammate={handleMessageTeammate}
            />
          )}

          {activeTab === 'rules' && (
            <RulesView
              currentUser={currentUser}
              rules={rules}
              onAcknowledgeRules={handleAcknowledgeRules}
              onAddRule={handleAddRule}
              onUpdateRule={handleUpdateRule}
              onDeleteRule={handleDeleteRule}
            />
          )}

          {activeTab === 'chat' && (
            <ChatView
              currentUser={currentUser}
              members={mergedMembers}
              messages={privateMessages}
              initialSelectedPlayerId={chatPlayerTarget}
              onSendMessage={handleSendMessage}
              onMarkThreadRead={handleMarkThreadRead}
            />
          )}
        </main>
      </div>

      {profileModalTarget && (
        <ProfileModal
          member={profileModalTarget}
          onClose={() => setProfileModalTarget(null)}
          onSave={handleSaveProfile}
        />
      )}

      <OfflineIndicator />

      {activeAlarmSession && (
        <TrainingAlarmOverlay
          session={activeAlarmSession}
          isTestMode={isTestAlarm}
          onRespond={async (status) => {
            if (!isTestAlarm && uid) {
              markAlarmDoneForSession(uid, activeAlarmSession.id);
              await handleTrainingRsvp(activeAlarmSession.id, status);
            }
            setIsTestAlarm(false);
            setActiveAlarmSession(null);
          }}
          onAutoTimeout={() => {
            if (!isTestAlarm && uid) {
              markAlarmDoneForSession(uid, activeAlarmSession.id);
            }
            setIsTestAlarm(false);
            setActiveAlarmSession(null);
          }}
        />
      )}
    </div>
  );
}
