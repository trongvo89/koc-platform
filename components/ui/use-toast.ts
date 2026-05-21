"use client";
import * as React from "react";
import type { ToastProps } from "@/components/ui/toast";

type ToasterToast = ToastProps & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
};

const TOAST_LIMIT = 3;
const TOAST_REMOVE_DELAY = 5000;

type State = { toasts: ToasterToast[] };

const listeners: Array<(state: State) => void> = [];
let memoryState: State = { toasts: [] };

function dispatch(updater: (s: State) => State) {
  memoryState = updater(memoryState);
  listeners.forEach((l) => l(memoryState));
}

function genId() {
  return Math.random().toString(36).slice(2);
}

type ToastInput = Omit<ToasterToast, "id"> & { id?: string };

export function toast({ ...props }: ToastInput) {
  const id = props.id ?? genId();
  const newToast: ToasterToast = { ...props, id, open: true };
  dispatch((state) => ({ toasts: [newToast, ...state.toasts].slice(0, TOAST_LIMIT) }));
  setTimeout(() => {
    dispatch((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  }, TOAST_REMOVE_DELAY);
  return id;
}

export function useToast() {
  const [state, setState] = React.useState<State>(memoryState);
  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const i = listeners.indexOf(setState);
      if (i > -1) listeners.splice(i, 1);
    };
  }, []);
  return { ...state, toast };
}
