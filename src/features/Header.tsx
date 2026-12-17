"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FlaskConical,
  Moon,
  Sun,
  ArrowLeft,
  ChartColumn,
  Workflow,
} from "lucide-react";
import { Help } from "./voice/Guide";

export default function Header({ active = false }: { active?: boolean }) {
  const path = usePathname();
  function checkCall(event: { preventDefault: () => void }) {
    if (
      active &&
      !window.confirm(
        "End the current voice call and leave the booking screen?",
      )
    ) {
      event.preventDefault();
    }
  }
  const [night, setNight] = useState(false);
  useEffect(() => {
    try {
      setNight(localStorage.getItem("hearth-theme") === "dark");
    } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = night ? "dark" : "light";
  }, [night]);
  return (
    <header>
      <div className="wrap nav">
        <div className="brand">
          <svg
            width="39"
            height="40"
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3 18Q3 15 6 12.5L16 4.6Q20 1.5 24 4.6L34 12.5Q37 15 37 18V31Q37 37 31 37H9Q3 37 3 31Z"
              fill="currentColor"
            />
            <path
              d="M11 21v4m6-9v14m6-17v15m6-9v5"
              stroke="white"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </svg>{" "}
          Hearth
        </div>
        <nav>
          <span className="demo">
            <FlaskConical />
            Demo mode
          </span>
          <div className="sections">
            {path !== "/" && (
              <Link className="report-link" href="/" aria-label="Voice booking">
                <ArrowLeft /> <span>Voice </span>booking
              </Link>
            )}
            <Link
              className="report-link"
              href="/architecture"
              aria-current={path === "/architecture" ? "page" : undefined}
              onNavigate={checkCall}
            >
              <Workflow /> Architecture
            </Link>
            <Link
              className="report-link"
              href="/performance"
              aria-label="Testing & Performance"
              aria-current={path === "/performance" ? "page" : undefined}
              onNavigate={checkCall}
            >
              <ChartColumn /> <span>Testing &amp; </span>Performance
            </Link>
          </div>
          {path === "/" && <Help />}
          <button
            className="icon-btn theme"
            aria-label={night ? "Use light theme" : "Use dark theme"}
            onClick={() => {
              setNight(!night);
              try {
                localStorage.setItem("hearth-theme", night ? "light" : "dark");
              } catch {}
            }}
          >
            {night ? <Sun /> : <Moon />}
          </button>
        </nav>
      </div>
    </header>
  );
}
