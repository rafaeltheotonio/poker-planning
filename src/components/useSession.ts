import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import { io, Socket } from "socket.io-client";

export type Team = "organizer" | "dev" | "qa" | "ux";

export interface Participant {
  userId: string;
  userName: string;
  team: Team | null;
  isCurrentUser: boolean;
  selectedCard: string | null;
}

export interface SessionState {
  sessionId: string;
  sessionName: string;
  participants: Participant[];
  isRevealed: boolean;
}

// Override opcional; sem ele o cliente conecta na mesma origem da página.
const HOST = process.env.NEXT_PUBLIC_HOST || "";
// "true" força HTTP long-polling (sem upgrade para WebSocket).
const POLLING_ONLY = process.env.NEXT_PUBLIC_SOCKET_POLLING_ONLY === "true";

function connectSocket (): Socket {
  const opts = POLLING_ONLY ? { transports: ["polling"] } : {};
  return HOST ? io(HOST, opts) : io(opts);
}

export function useSession () {
  const router = useRouter();
  const { sessionId } = useParams() as { sessionId?: string };
  const socketRef = useRef<Socket | null>(null);

  const [sessionData, setSessionData] = useState<SessionState>({
    sessionId: "",
    sessionName: "",
    participants: [],
    isRevealed: false,
  });

  const [userId, setUserId] = useState<string>("");
  const [userName, setUserName] = useState<string>("");
  const [userTeam, setUserTeam] = useState<Team | null>(null);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [inviteLink, setInviteLink] = useState<string>("");

  useEffect(() => {
    if (!sessionId) {
      router.push("/");
      return;
    }

    const storedUserId = getOrCreateUserId();
    const storedUserName = getStoredUserName();
    const storedUserTeam = getStoredUserTeam();

    if (!storedUserName) {
      router.push(`/${sessionId}/join`);
      return;
    }

    setUserId(storedUserId);
    setUserName(storedUserName);
    setUserTeam(storedUserTeam);
    generateInviteLink();

    // Certifique-se de que a função de cleanup é sempre retornada
    const cleanup = initializeSocketConnection(storedUserId, storedUserName, storedUserTeam);
    return cleanup || (() => { });
  }, [sessionId, router]);


  /** 🔹 Obtém ou gera um novo userId */
  function getOrCreateUserId (): string {
    let storedUserId = localStorage.getItem("pokerUserId");
    if (!storedUserId) {
      storedUserId = uuidv4();
      localStorage.setItem("pokerUserId", storedUserId);
    }
    return storedUserId;
  }

  /** 🔹 Obtém o nome do usuário armazenado */
  function getStoredUserName (): string | null {
    return localStorage.getItem("pokerUserName");
  }

  /** 🔹 Obtém o time do usuário armazenado */
  function getStoredUserTeam (): Team | null {
    return localStorage.getItem("pokerUserTeam") as Team | null;
  }

  /** 🔹 Inicializa a conexão com o WebSocket */
  function initializeSocketConnection (storedUserId: string, storedUserName: string, storedUserTeam: Team | null): () => void {
    socketRef.current = connectSocket();
    const socket = socketRef.current;

    socket.emit("join_room", { sessionId, userId: storedUserId, userName: storedUserName, team: storedUserTeam });

    socket.on("session_update", (data: SessionState) => updateSessionData(data, storedUserId));
    socket.on("flip_cards", startCountdownBeforeReveal);
    socket.on("redirect_to_home", () => router.push("/"));

    return () => socket.disconnect();
  }

  /** 🔹 Atualiza os dados da sessão */
  function updateSessionData (data: SessionState, storedUserId: string) {
    setSessionData({
      ...data,
      participants: data.participants.map((p) => ({
        ...p,
        isCurrentUser: p.userId === storedUserId,
      })),
    });

    const myParticipant = data.participants.find((p) => p.userId === storedUserId);
    if (myParticipant) {
      setSelectedCard(myParticipant.selectedCard);
    }
  }

  /** 🔹 Gera o link de convite */
  function generateInviteLink () {
    setInviteLink(typeof window !== "undefined"
      ? `${window.location.origin}/${sessionId}/join`
      : `${HOST}/${sessionId}/join`
    );
  }

  /** 🔹 Inicia a contagem regressiva antes de revelar os votos */
  function startCountdownBeforeReveal () {
    let c = 3;
    setCountdown(c);
    const timer = setInterval(() => {
      c -= 1;
      setCountdown(c);
      if (c <= 0) {
        clearInterval(timer);
        setCountdown(null);
        setIsRevealed(true);
      }
    }, 1000);
  }

  /** 🔹 Define se os votos foram revelados */
  function setIsRevealed (isRevealed: boolean) {
    setSessionData((prev) => ({ ...prev, isRevealed }));
    socketRef.current?.emit("set_revealed", { sessionId, isRevealed });
  }

  /** 🔹 Seleciona um card */
  function handleSelectCard (cardValue: string) {
    setSelectedCard(cardValue);
    socketRef.current?.emit("select_card", { sessionId, userId, cardValue });
  }

  /** 🔹 Revela os votos */
  function handleFlipCards () {
    socketRef.current?.emit("flip_cards", { sessionId });
  }

  /** 🔹 Reinicia a votação */
  function handleNewVoting () {
    socketRef.current?.emit("reset_voting", { sessionId });
  }

  /** 🔹 Obtém os votos válidos */
  function getVotedCards () {
    return sessionData.participants.map((p) => ({
      userId: p.userId,
      userName: p.userName,
      selectedCard: p.selectedCard,
    }));
  }

  /** 🔹 Cria uma nova sessão */
  function createSession (sessionName: string) {
    socketRef.current = connectSocket();
    const socket = socketRef.current;

    const sessionId = uuidv4();
    socket.emit("create_room", { sessionId, sessionName });

    return sessionId;
  }

  /** 🔹 Troca o time do usuário atual sem sair da sessão */
  function changeTeam (team: Team | null) {
    if (team) localStorage.setItem("pokerUserTeam", team);
    else localStorage.removeItem("pokerUserTeam");
    setUserTeam(team);

    // Reenvia join_room: o servidor atualiza o time do participante existente
    // (mesmo userId), mantendo voto e sessão. Se a conexão caiu, reconecta.
    const socket = socketRef.current;
    if (!socket) return;
    const payload = { sessionId, userId, userName, team };
    if (socket.connected) {
      socket.emit("join_room", payload);
    } else {
      socket.once("connect", () => socket.emit("join_room", payload));
      socket.connect();
    }
  }

  /** 🔹 Verifica se o usuário está na sessão */
  function isCurrentUserOnSession () {
    return sessionData.participants.some((p) => p.userId === userId);
  }

  return {
    sessionData,
    user: { userId, userName, userTeam },
    selectedCard,
    countdown,
    inviteLink,
    createSession,
    handleSelectCard,
    handleFlipCards,
    handleNewVoting,
    changeTeam,
    getVotedCards,
    setIsRevealed,
  };
}
