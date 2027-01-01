// Shared by the server and the page.
export const limits = { radius: [0, 80], rotate: [-10, 10], css: 2000 };
export const defaultRadius = 12;

// A widget only gets a card, and the space around it, if something makes the card visible.
export const hasCard = ({ background, gradient, border, css }) =>
  Boolean(background || gradient || border || /\.card\b/.test(css));
