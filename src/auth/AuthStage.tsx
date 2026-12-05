import type { CSSProperties, ReactNode } from "react";
import { stickerUrl } from "../stickers";

const burst = [
  { id: "sparkles-yellow", left: "3%", top: "7%", fromX: "40vw", fromY: "34vh", r: "8deg", d: "0.04s" },
  { id: "star-yellow", left: "18%", top: "24%", fromX: "26vw", fromY: "16vh", r: "-18deg", d: "0s" },
  { id: "airplane", left: "2%", top: "46%", fromX: "42vw", fromY: "-2vh", r: "-12deg", d: "0.2s" },
  { id: "bunny-face", left: "16%", top: "68%", fromX: "28vw", fromY: "-24vh", r: "-6deg", d: "0.1s" },
  { id: "tape-blue", left: "8%", top: "88%", fromX: "34vw", fromY: "-36vh", r: "14deg", d: "0.12s" },
  { id: "book-stack", left: "46%", top: "90%", fromX: "-2vw", fromY: "-38vh", r: "-8deg", d: "0.22s" },
  { id: "paperclip", left: "62%", top: "78%", fromX: "-18vw", fromY: "-30vh", r: "16deg", d: "0.16s" },
  { id: "coffee-mug", left: "90%", top: "60%", fromX: "-40vw", fromY: "-10vh", r: "-10deg", d: "0.18s" },
  { id: "plant", left: "86%", top: "34%", fromX: "-36vw", fromY: "10vh", r: "10deg", d: "0.14s" },
  { id: "pushpin-pink", left: "70%", top: "16%", fromX: "-22vw", fromY: "26vh", r: "20deg", d: "0.08s" },
  { id: "heart-pink", left: "52%", top: "5%", fromX: "-4vw", fromY: "36vh", r: "12deg", d: "0.06s" },
  { id: "headphones", left: "28%", top: "4%", fromX: "16vw", fromY: "38vh", r: "-4deg", d: "0.02s" },
];

// Shared grid, bookmark, and stickers behind the login and sign up cards.
export function AuthStage({ children }: { children: ReactNode }) {
  return (
    <main className="auth-stage">
      <svg className="page-bookmark" viewBox="0 0 80 320" aria-hidden>
        <path d="M8 0h64v304L40 252 8 308V0z" fill="#e23b45" stroke="#171717" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="40" cy="52" r="8" fill="#fff1b8" stroke="#171717" strokeWidth="3" />
      </svg>
      <div className="login-burst" aria-hidden>
        {burst.map((sticker) => {
          const url = stickerUrl(sticker.id);
          if (!url) return null;
          const style = {
            left: sticker.left,
            top: sticker.top,
            "--from-x": sticker.fromX,
            "--from-y": sticker.fromY,
            "--r": sticker.r,
            "--d": sticker.d,
          } as CSSProperties;
          return <img key={sticker.id} className="login-burst-sticker" src={url} alt="" style={style} />;
        })}
      </div>
      {stickerUrl("house-color") ? <img className="auth-corner" src={stickerUrl("house-color")} alt="" /> : null}
      {children}
    </main>
  );
}
