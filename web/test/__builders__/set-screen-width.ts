type HappyDomWindow = Window & { happyDOM: { setViewport: (viewport: { width: number }) => void } };

export const PHONE_WIDTH = 360;
export const COMPUTER_WIDTH = 1280;

export const setScreenWidth = (width: number) => (window as unknown as HappyDomWindow).happyDOM.setViewport({ width });
