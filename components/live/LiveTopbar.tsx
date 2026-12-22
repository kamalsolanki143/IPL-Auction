"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FileSpreadsheet,
  Gavel,
  Home,
  SlidersHorizontal,
  Users,
} from "lucide-react";

export function LiveTopbar({
  middle,
  right,
}: {
  middle?: React.ReactNode;
  right?: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <header className="tv-topbar">
      <div className="tv-topbar-left">
        <Link href="/" className="tv-brand">
          <div className="tv-emblem">28</div>
          <div className="tv-brand-copy">
            <strong>MEGA AUCTION</strong>
            <span>2028 · SEASON 21</span>
          </div>
        </Link>
      </div>

      <nav className="tv-nav" aria-label="Primary navigation">
        <Link href="/" className={`tv-nav-link ${pathname === "/" ? "is-active" : ""}`}>
          <Home size={13} /> Home
        </Link>
        <Link
          href="/players"
          className={`tv-nav-link ${pathname === "/players" ? "is-active" : ""}`}
        >
          <Users size={13} /> Players
        </Link>
        <Link href="/rules" className={`tv-nav-link ${pathname === "/rules" ? "is-active" : ""}`}>
          <BookOpen size={13} /> Rules
        </Link>
        <Link href="/setup" className={`tv-nav-link ${pathname === "/setup" ? "is-active" : ""}`}>
          <SlidersHorizontal size={13} /> Setup
        </Link>
        <Link
          href="/auction"
          className={`tv-nav-link ${pathname === "/auction" ? "is-active" : ""}`}
        >
          <Gavel size={13} /> Live Stage
        </Link>
        <Link
          href="/auction/report"
          className={`tv-nav-link ${pathname === "/auction/report" ? "is-active" : ""}`}
        >
          <FileSpreadsheet size={13} /> Report
        </Link>
      </nav>

      <div className="tv-topbar-right">
        {middle}
        {right}
      </div>
    </header>
  );
}
