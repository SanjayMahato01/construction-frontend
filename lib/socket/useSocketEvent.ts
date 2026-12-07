"use client";

import { useEffect, useRef } from "react";
import { useSocket } from "./SocketProvider";
import type { SocketEventName } from "./events";

export function useSocketEvent<T = any>(
  event: SocketEventName,
  handler: (payload: T) => void
) {
  const { socket } = useSocket();
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!socket) return;
    const listener = (payload: T) => handlerRef.current(payload);
    socket.on(event as string, listener);
    return () => {
      socket.off(event as string, listener);
    };
  }, [socket, event]);
}