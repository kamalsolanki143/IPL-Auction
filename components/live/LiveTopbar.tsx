"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileSpreadsheet, Gavel, SlidersHorizontal } from "lucide-react";

export function LiveTopbar({
  middle,
  right,
}: {
  middle?: React.ReactNode;
  right?: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <header className="lv-topbar">
      <Link href="/" className="lv-brand">
        <div className="lv-emblem">28</div>
        <div>
          <strong>IPL MEGA AUCTION</strong>
          <span>Season 21 · College Console</span>
        </div>
      </Link>

      {middle && <div className="lv-topbar-mid">{middle}</div>}

      <div className="lv-topbar-actions">
        <Link href="/rules" className={`lv-nav-btn ${pathname === "/rules" ? "is-active" : ""}`}>
          <BookOpen size={13} /> Rules
        </Link>
        <Link href="/setup" className={`lv-nav-btn ${pathname === "/setup" ? "is-active" : ""}`}>
          <SlidersHorizontal size={13} /> Setup
        </Link>
        <Link href="/auction" className={`lv-nav-btn ${pathname === "/auction" ? "is-active" : ""}`}>
          <Gavel size={13} /> Live
        </Link>
        <Link
          href="/auction/report"
          className={`lv-nav-btn ${pathname === "/auction/report" ? "is-active" : ""}`}
        >
          <FileSpreadsheet size={13} /> Report
        </Link>
        {right}
      </div>
    </header>
  );
}
