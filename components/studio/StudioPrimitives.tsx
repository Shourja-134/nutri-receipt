"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

type IconSpec = {
  paths: string[];
  fillRule?: "evenodd" | "nonzero";
};

const ICON_SPECS: Record<string, IconSpec> = {
  play_arrow: { paths: ["M8 5v14l11-7z"] },
  restart_alt: {
    paths: [
      "M12 5V2L8 6l4 4V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"
    ]
  },
  tune: {
    paths: [
      "M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z"
    ]
  },
  search: {
    paths: [
      "M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"
    ]
  },
  error: {
    paths: [
      "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
    ]
  },
  arrow_forward: {
    paths: ["M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"]
  },
  subdirectory_arrow_right: {
    paths: ["M19 15l-6 6-1.42-1.42L15.17 16H4V4h2v10h9.17l-3.59-3.58L13 9l6 6z"]
  },
  auto_awesome: {
    paths: [
      "M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z"
    ]
  },
  add_shopping_cart: {
    paths: [
      "M11 9h2V6h3V4h-3V1h-2v3H8v2h3v3zm-4 9c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2zm-8.9-5h7.45c.75 0 1.41-.41 1.75-1.03l3.86-7.01L19.42 4l-3.87 7H8.53L4.27 2H1v2h2l3.6 7.59-1.35 2.44C4.52 15.37 5.48 17 7 17h12v-2H7l1.1-2z"
    ]
  },
  receipt_long: {
    paths: [
      "M19.5 3.5L18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2v14H3v3c0 1.66 1.34 3 3 3h12c1.66 0 3-1.34 3-3V2l-1.5 1.5zM15 20H6c-.55 0-1-.45-1-1v-1h10v2zm4-1c0 .55-.45 1-1 1s-1-.45-1-1v-3H8V5h11v14z",
      "M9 7h6v2H9zm7 0h2v2h-2zm-7 3h6v2H9zm7 0h2v2h-2z"
    ]
  },
  close: {
    paths: [
      "M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
    ]
  },
  upload_file: {
    paths: [
      "M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11zM8 15.01l1.41 1.41L11 14.84V19h2v-4.16l1.59 1.59L16 15.01 12.01 11z"
    ]
  },
  science: {
    paths: [
      "M19.8 18.4L14 10.67V6.5l1.35-1.69c.26-.33.03-.81-.39-.81H9.04c-.42 0-.65.48-.39.81L10 6.5v4.17L4.2 18.4c-.49.66-.02 1.6.8 1.6h14c.82 0 1.29-.94.8-1.6z"
    ]
  },
  webhook: {
    paths: [
      "M17.5 12a3.5 3.5 0 0 0-3.45 2.91l-3.22.02a2 2 0 1 1-1.93-2.51c.26 0 .51.05.75.15l1.33-2.31A3.5 3.5 0 1 0 9.5 4a3.5 3.5 0 0 0 2.02 6.35l-1.57 2.72A4 4 0 1 0 11.83 18l2.29-.01A3.5 3.5 0 1 0 17.5 12z"
    ]
  },
  alt_route: {
    paths: [
      "M9.78 11.16l-1.42 1.42a7.17 7.17 0 0 1-.89-1.08l1.61-1.16c.22.3.46.57.7.82zM11 4.16l2-2L15 4.16l-1.42 1.42V9c0 1.44.57 2.76 1.59 3.78L17.4 15H19l-3 3-3-3h1.59l-1.99-1.99A7.31 7.31 0 0 1 11 9V4.16zM5 6h2v3c0 .29.03.57.08.84l-1.97.4C5.04 9.84 5 9.42 5 9V6zm5.5 11.5v2.5h-2v-2.5c0-1.1-.43-2.16-1.2-2.93l-1.4-1.41 1.41-1.41 1.41 1.41c1.14 1.14 1.78 2.69 1.78 4.34z"
    ]
  },
  shopping_basket: {
    paths: [
      "M17.21 9l-4.38-6.56a1 1 0 0 0-1.66 0L6.79 9H2c-.55 0-1 .45-1 1 0 .09.01.18.04.27l2.54 9.27c.23.84 1 1.46 1.92 1.46h13c.92 0 1.69-.62 1.93-1.46l2.54-9.27L23 10c0-.55-.45-1-1-1h-4.79zM9 9l3-4.4L15 9H9zm3 8c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"
    ]
  },
  psychology: {
    paths: [
      "M13 8.57c-.79 0-1.43.64-1.43 1.43s.64 1.43 1.43 1.43 1.43-.64 1.43-1.43-.64-1.43-1.43-1.43z",
      "M13 3C9.25 3 6.2 5.94 6.02 9.64L4.1 12.2c-.25.33-.01.8.4.8H6v3c0 1.1.9 2 2 2h1v3h7v-4.68c2.36-1.12 4-3.53 4-6.32 0-3.87-3.13-7-7-7zm3.49 7.82c-.14.54-.39 1.02-.73 1.44l.58 1-.87.5-.58-.99a3.35 3.35 0 0 1-1.39.55V14h-1v-.68a3.35 3.35 0 0 1-1.39-.55l-.58.99-.87-.5.58-1a3.27 3.27 0 0 1-.73-1.44l-1.15.16-.14-.99 1.16-.16c.05-.56.22-1.08.48-1.55l-.95-.64.56-.83.95.64c.42-.38.91-.67 1.46-.83V6h1v1.02c.55.16 1.04.45 1.46.83l.95-.64.56.83-.95.64c.26.47.43.99.48 1.55l1.16.16-.14.99-1.15-.16z"
    ]
  },
  verified_user: {
    paths: [
      "M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"
    ]
  },
  mark_email_read: {
    paths: [
      "M12 19a7 7 0 0 1 7-7c.7 0 1.37.1 2 .29V6c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h7.09c-.05-.33-.09-.66-.09-1zM5 6l7 4.38L19 6v2l-7 4.38L5 8V6zm12.34 15l-3.54-3.54 1.41-1.41 2.12 2.12 4.24-4.24L23 15.34 17.34 21z"
    ]
  },
  visibility: {
    paths: [
      "M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"
    ]
  },
  visibility_off: {
    paths: [
      "M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46A11.804 11.804 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"
    ]
  },
  star: {
    paths: [
      "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
    ]
  },
  star_outline: {
    paths: [
      "M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z"
    ]
  },
  done_all: {
    paths: [
      "M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z"
    ]
  },
  check: {
    paths: ["M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"]
  },
  undo: {
    paths: [
      "M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z"
    ]
  },
  redo: {
    paths: [
      "M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z"
    ]
  },
  refresh: {
    paths: [
      "M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"
    ]
  },
  savings: {
    paths: [
      "M19.83 7.5l-2.27-2.27c.07-.42.18-.81.32-1.15.23-.54-.17-1.08-.75-1.08h-.05c-.86 0-1.69.36-2.3.95C14.15 4.54 13.48 5 12 5c-3.87 0-7 2.69-7 6 0 1.46.54 2.79 1.43 3.84l-.43 2.57c-.1.61.37 1.17.99 1.17h1.47c.42 0 .8-.26.94-.65L9.7 17h4.6l.3.93c.14.39.52.65.94.65h1.47c.62 0 1.09-.56.99-1.17l-.34-2.02c.83-.69 1.34-1.64 1.34-2.72V11c1.1 0 2-.9 2-2V8c0-.28-.22-.5-.5-.5h-.67zM13 10h-2V8h2v2zm3 1.5c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"
    ]
  },
  balance: {
    paths: [
      "M13 7.83c.85-.3 1.53-.98 1.83-1.83H18l-3 7c0 1.66 1.57 3 3.5 3s3.5-1.34 3.5-3l-3-7h2V4h-6.17C14.42 2.83 13.31 2 12 2s-2.42.83-2.83 2H3v2h2l-3 7c0 1.66 1.57 3 3.5 3S9 14.66 9 13l-3-7h3.17c.3.85.98 1.53 1.83 1.83V19H2v2h20v-2h-9V7.83zm8.2 5.17h-5.4L18.5 6.8 21.2 13zM8.2 13H2.8L5.5 6.8 8.2 13z"
    ]
  },
  favorite: {
    paths: [
      "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
    ]
  },
  delete: {
    paths: [
      "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
    ]
  },
  add: {
    paths: ["M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"]
  },
  remove: {
    paths: ["M19 13H5v-2h14v2z"]
  },
  history: {
    paths: [
      "M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"
    ]
  },
  touch_app: {
    paths: [
      "M9 11.24V7.5C9 6.12 10.12 5 11.5 5S14 6.12 14 7.5v3.74c1.21-.81 2-2.18 2-3.74C16 5.01 13.99 3 11.5 3S7 5.01 7 7.5c0 1.56.79 2.93 2 3.74zm9.84 4.63l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z"
    ]
  },
  arrow_selector_tool: {
    paths: [
      "M7 2l12 11.2-5.8.5 3.3 7.3-2.2 1-3.2-7.4-4.1 3.9V2z"
    ]
  },
  pan_tool: {
    paths: [
      "M23 5.5V20c0 2.2-1.8 4-4 4h-7.3c-1.08 0-2.1-.43-2.85-1.19L1 14.83s1.26-1.23 1.3-1.25c.22-.19.49-.29.79-.29.22 0 .42.06.6.16.04.01 4.31 2.46 4.31 2.46V4c0-.83.67-1.5 1.5-1.5S11 3.17 11 4v7h1V1.5c0-.83.67-1.5 1.5-1.5S15 .67 15 1.5V11h1V2.5c0-.83.67-1.5 1.5-1.5S19 1.67 19 2.5V11h1V5.5c0-.83.67-1.5 1.5-1.5S23 4.67 23 5.5z"
    ]
  },
  fit_screen: {
    paths: [
      "M17 4h3c1.1 0 2 .9 2 2v2h-2V6h-3V4zM4 8V6h3V4H4c-1.1 0-2 .9-2 2v2h2zm16 8v2h-3v2h3c1.1 0 2-.9 2-2v-2h-2zM7 18H4v-2H2v2c0 1.1.9 2 2 2h3v-2zM18 8H6v8h12V8z"
    ]
  },
  map: {
    paths: [
      "M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z"
    ]
  },
  schedule: {
    paths: [
      "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"
    ]
  },
  smart_toy: {
    paths: [
      "M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3zM7.5 11.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5S9.83 13 9 13s-1.5-.67-1.5-1.5zM16 17H8v-2h8v2zm-1-4c-.83 0-1.5-.67-1.5-1.5S14.17 10 15 10s1.5.67 1.5 1.5S15.83 13 15 13z"
    ]
  },
  hourglass_empty: {
    paths: [
      "M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2H6zm10 14.5V20H8v-3.5l4-4 4 4zm-4-5l-4-4V4h8v3.5l-4 4z"
    ]
  },
  http: {
    paths: [
      "M4.5 11h-2V9H1v6h1.5v-2.5h2V15H6V9H4.5v2zm2.5-.5h1.5V15H10v-4.5h1.5V9H7v1.5zm5.5 0H14V15h1.5v-4.5H17V9h-4.5v1.5zm9-1.5H18v6h1.5v-2h2c.8 0 1.5-.7 1.5-1.5v-1c0-.8-.7-1.5-1.5-1.5zm0 2.5h-2v-1h2v1z"
    ]
  },
  tag: {
    paths: [
      "M20 10V8h-4V4h-2v4h-4V4H8v4H4v2h4v4H4v2h4v4h2v-4h4v4h2v-4h4v-2h-4v-4h4zm-6 4h-4v-4h4v4z"
    ]
  },
  database: {
    paths: [
      "M12 3C7.58 3 4 4.79 4 7v10c0 2.21 3.58 4 8 4s8-1.79 8-4V7c0-2.21-3.58-4-8-4zm0 2c3.87 0 6 1.5 6 2s-2.13 2-6 2-6-1.5-6-2 2.13-2 6-2zm6 12c0 .5-2.13 2-6 2s-6-1.5-6-2v-2.23c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23V17zm0-5c0 .5-2.13 2-6 2s-6-1.5-6-2V9.77c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23V12z"
    ]
  }
};

export function MaterialIcon({
  name,
  className = "text-[16px]",
  filled = false
}: {
  name: string;
  className?: string;
  filled?: boolean;
}) {
  const spec = ICON_SPECS[name];
  if (!spec) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={`inline-block w-[1em] h-[1em] shrink-0 align-middle ${className}`}
      >
        <circle cx="12" cy="12" r="4" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      data-filled={filled ? "true" : undefined}
      className={`inline-block w-[1em] h-[1em] shrink-0 align-middle ${className}`}
    >
      {spec.paths.map((d, index) => (
        <path key={index} d={d} fillRule={spec.fillRule} />
      ))}
    </svg>
  );
}

export function StudioLogoMark() {
  return (
    <div
      className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500/25 via-emerald-500/10 to-teal-500/20 border border-emerald-400/40 shadow-[0_0_18px_rgba(16,185,129,0.28)] flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M6 3.5L8 2L10 3.5L12 2L14 3.5L16 2L18 3.5V20.5L16 19L14 20.5L12 19L10 20.5L8 19L6 20.5V3.5Z"
          stroke="#34D399"
          strokeWidth="1.75"
          strokeLinejoin="round"
          fill="rgba(16, 185, 129, 0.14)"
        />
        <path
          d="M9.5 14.5C9.5 11.2 12 9 15 9C15 12 12.8 14.5 9.5 14.5Z"
          fill="#34D399"
        />
        <path
          d="M9.5 14.5L13 11"
          stroke="#052E16"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function StudioStatusBadge({
  children,
  tone = "neutral",
  pulse = false
}: {
  children: ReactNode;
  tone?: "neutral" | "success" | "accent" | "logic" | "error";
  pulse?: boolean;
}) {
  const toneClasses = {
    neutral: "bg-slate-900/70 border-white/10 text-zinc-300",
    success:
      "bg-emerald-500/15 border-emerald-400/35 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.18)]",
    accent:
      "bg-violet-500/15 border-violet-400/40 text-violet-200 shadow-[0_0_16px_rgba(139,92,246,0.2)]",
    logic: "bg-amber-500/15 border-amber-400/35 text-amber-300",
    error: "bg-rose-500/15 border-rose-400/35 text-rose-300"
  }[tone];

  const dotColor = {
    neutral: "bg-zinc-400 text-zinc-400",
    success: "bg-emerald-400 text-emerald-400",
    accent: "bg-violet-400 text-violet-400",
    logic: "bg-amber-400 text-amber-400",
    error: "bg-rose-400 text-rose-400"
  }[tone];

  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-label text-label-sm shrink-0 ${toneClasses}`}
    >
      {pulse && (
        <span
          className={`w-1.5 h-1.5 rounded-full ${dotColor} beacon-dot`}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}

export function StudioIconButton({
  icon,
  label,
  active = false,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: string;
  label: string;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center w-8 h-8 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors duration-state-change ease-state-change disabled:opacity-40 disabled:pointer-events-none ${
        active
          ? "bg-primary/20 text-accent"
          : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high"
      } ${className}`}
      {...props}
    >
      <MaterialIcon name={icon} className="text-[18px]" />
    </button>
  );
}

export function StudioToggle({
  checked,
  onChange,
  label,
  id
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  id?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        checked ? "bg-primary" : "bg-surface-container-highest"
      }`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-on-primary transition-transform duration-state-change ease-state-change ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}
