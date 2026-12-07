import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  KeyRound,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  Zap,
  Sparkles,
  Smile,
  MessageCircleHeart,
} from 'lucide-react';
import { ADMIN_PIN, WORKSPACE_PASSCODE } from '../services/supabaseClient';
import { AgentSession } from '../types';
import { BrandLogo } from './BrandLogo';

interface WorkspaceGateProps {
  onLogin: (session: AgentSession) => void;
}

const FUN_QUIPS = [
  'Zero typing panic. 100% chill replies.',
  'Turning "Where is my order?!" into "Thank you!"',
  'Ctrl+C / Ctrl+V retired today.',
];

export const WorkspaceGate: React.FC<WorkspaceGateProps> = ({ onLogin }) => {
  const [agentName, setAgentName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [wantsAdmin, setWantsAdmin] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [error, setError] = useState('');
  const [quipIndex] = useState(() => Math.floor(Math.random() * FUN_QUIPS.length));

  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.gate-stagger',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'opacity,transform',
        }
      );

      gsap.fromTo(
        '.chat-float',
        { scale: 0.88, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.65,
          stagger: 0.12,
          delay: 0.2,
          ease: 'back.out(1.5)',
          clearProps: 'opacity',
        }
      );

      gsap.to('.chat-float-1', {
        y: -10,
        rotation: -1.5,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      gsap.to('.chat-float-2', {
        y: 12,
        rotation: 1.5,
        duration: 3.3,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      gsap.to('.chat-float-3', {
        y: -8,
        rotation: 1,
        duration: 3.0,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const shakeCard = () => {
    if (!cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { x: -10 },
      { x: 0, duration: 0.45, ease: 'elastic.out(1, 0.35)' }
    );
  };

  const getMoodBanner = () => {
    const clean = agentName.trim();
    if (error) {
      return { emoji: '🤨', text: 'Oops! Secret code check karo ek baar!' };
    }
    if (showPasscode) {
      return { emoji: '🫣', text: 'Shh... passcode dekh rahe ho!' };
    }
    if (wantsAdmin) {
      return { emoji: '👑', text: 'Boss Mode! Handle with superpower!' };
    }
    if (clean.length >= 2) {
      return {
        emoji: '😎',
        text: `Agent ${clean} ready! Chalo chats udaate hain!`,
      };
    }
    return { emoji: '☕', text: FUN_QUIPS[quipIndex] };
  };

  const mood = getMoodBanner();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = agentName.trim();
    if (cleanName.length < 2) {
      setError('Arre naam toh daalo! (Kam se kam 2 letters)');
      shakeCard();
      return;
    }
    if (passcode.trim() !== WORKSPACE_PASSCODE) {
      setError('Galat passcode! Team Lead se secret code pucho.');
      shakeCard();
      return;
    }
    if (wantsAdmin && adminPin.trim() !== ADMIN_PIN) {
      setError('Admin PIN match nahi hua.');
      shakeCard();
      return;
    }

    const enter = () => {
      onLogin({
        agentName: cleanName,
        isAdmin: wantsAdmin,
        preferredLang: 'hinglish',
        compactMode: false,
        loggedInAt: new Date().toISOString(),
      });
    };

    if (cardRef.current) {
      gsap.to(cardRef.current, {
        scale: 0.97,
        y: -8,
        opacity: 0,
        duration: 0.22,
        ease: 'power2.in',
        onComplete: enter,
      });
    } else {
      enter();
    }
  };

  return (
    <div
      ref={rootRef}
      className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#F0F5FF] via-[#FAF8FF] to-[#FFF7ED] flex flex-col items-center justify-center p-4 sm:p-6"
    >
      {/* Bright Cheerful Glow Blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-200/45 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-amber-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 w-96 h-96 rounded-full bg-sky-200/45 blur-3xl" />

      {/* Playful Floating Support Chat Bubbles (Desktop) */}
      <div className="hidden lg:block pointer-events-none">
        <div className="chat-float chat-float-1 absolute top-16 left-[10%] bg-white/95 backdrop-blur border border-indigo-100 shadow-lg shadow-indigo-500/10 rounded-2xl px-4 py-2.5 max-w-[230px]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-rose-500">
            Customer Chat
          </div>
          <div className="text-xs font-semibold text-slate-800 mt-0.5">
            "Sir mera order kahan pahucha?! 📦"
          </div>
        </div>

        <div className="chat-float chat-float-2 absolute top-24 right-[10%] bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-lg shadow-indigo-500/25 rounded-2xl px-4 py-2.5 max-w-[240px]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
            <Zap className="w-3 h-3" /> XtraReply Speed
          </div>
          <div className="text-xs font-semibold mt-0.5">
            "1 click mein tracking reply sent! ⚡"
          </div>
        </div>

        <div className="chat-float chat-float-3 absolute bottom-20 left-[12%] bg-white/95 backdrop-blur border border-emerald-200 shadow-lg shadow-emerald-500/10 rounded-2xl px-4 py-2.5 flex items-center gap-2">
          <MessageCircleHeart className="w-5 h-5 text-emerald-500 shrink-0" />
          <div>
            <div className="text-xs font-bold text-slate-800">5-Star Happy Customer!</div>
            <div className="text-[10px] text-emerald-600 font-semibold">
              Saved 45 seconds of typing
            </div>
          </div>
        </div>
      </div>

      {/* Main Bright Login Card */}
      <div
        ref={cardRef}
        className="relative w-full max-w-[450px] bg-white/95 backdrop-blur rounded-3xl shadow-[0_24px_60px_-15px_rgba(79,70,229,0.2)] border border-white ring-1 ring-slate-200/80 overflow-hidden"
      >
        {/* Top Colorful Accent Strip */}
        <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-400" />

        {/* Header */}
        <div className="px-7 pt-6 pb-5 border-b border-slate-100 bg-gradient-to-b from-indigo-50/40 to-white">
          <div className="gate-stagger flex items-center justify-between gap-3">
            <BrandLogo size="lg" showSubtitle />
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full shadow-2xs">
              <Smile className="w-3.5 h-3.5 text-amber-500" />
              Happy Desk
            </span>
          </div>

          {/* Interactive Fun Mood Pill */}
          <div className="gate-stagger mt-4 flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-indigo-50 to-violet-50/80 border border-indigo-100 px-3.5 py-2.5">
            <span className="text-lg leading-none select-none">{mood.emoji}</span>
            <span className="text-xs font-semibold text-indigo-950">{mood.text}</span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2.5 font-semibold">
              {error}
            </div>
          )}

          <div className="gate-stagger">
            <label
              htmlFor="gate-agent-name"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              Aapka Naam (Agent Name)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="gate-agent-name"
                name="agentName"
                type="text"
                autoComplete="name"
                value={agentName}
                onChange={(e) => {
                  setAgentName(e.target.value);
                  setError('');
                }}
                placeholder="e.g. Rahul, Priya, Aman"
                autoFocus
                className="w-full h-11 pl-10 pr-3.5 text-sm text-slate-900 bg-slate-50/70 focus:bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-4 focus:ring-[#4F46E5]/15 focus:border-[#4F46E5] transition"
              />
            </div>
          </div>

          <div className="gate-stagger">
            <label
              htmlFor="gate-passcode"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              Team Secret Passcode
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="gate-passcode"
                name="passcode"
                type={showPasscode ? 'text' : 'password'}
                autoComplete="current-password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  setError('');
                }}
                placeholder="Enter team passcode"
                className="w-full h-11 pl-10 pr-10 text-sm text-slate-900 bg-slate-50/70 focus:bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-4 focus:ring-[#4F46E5]/15 focus:border-[#4F46E5] transition"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((v) => !v)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#4F46E5] cursor-pointer p-1 transition"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="gate-stagger pt-0.5">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none">
              <input
                id="gate-admin-toggle"
                type="checkbox"
                checked={wantsAdmin}
                onChange={(e) => {
                  setWantsAdmin(e.target.checked);
                  setError('');
                }}
                className="rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
              />
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
              Team Lead Mode (Admin PIN)
            </label>

            {wantsAdmin && (
              <div className="mt-2.5">
                <input
                  id="gate-admin-pin"
                  type="password"
                  value={adminPin}
                  onChange={(e) => {
                    setAdminPin(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter Team Lead PIN"
                  className="w-full h-10 px-3.5 text-sm rounded-xl border border-amber-300 bg-amber-50/50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-amber-400/20"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            className="gate-stagger w-full h-12 flex items-center justify-center gap-2 bg-gradient-to-r from-[#4F46E5] via-[#5B52F0] to-[#6366F1] hover:from-[#4338CA] hover:to-[#4F46E5] active:scale-[0.98] text-white font-bold text-sm rounded-2xl transition-colors cursor-pointer shadow-lg shadow-indigo-500/25"
          >
            <Zap className="w-4 h-4 text-amber-300" />
            Zap Me In!
          </button>

          {WORKSPACE_PASSCODE === 'xtrareply2026' && (
            <div className="gate-stagger rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-[#4F46E5] shrink-0" />
              <div className="leading-snug">
                <span className="font-semibold text-slate-800">Passcode:</span>{' '}
                <code className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-[#4F46E5] font-semibold">
                  xtrareply2026
                </code>
                <span className="mx-1.5 text-slate-400">·</span>
                <span className="font-semibold text-slate-800">Admin:</span>{' '}
                <code className="px-1.5 py-0.5 bg-white border border-slate-200 rounded text-slate-700 font-semibold">
                  2468
                </code>
              </div>
            </div>
          )}
        </form>
      </div>

      <p className="relative mt-5 text-xs text-slate-500 font-medium">
        Built with ⚡ for <span className="text-slate-700 font-bold">Customer Support</span>{' '}
        <span className="text-[#4F46E5] font-bold">Heroes</span>
      </p>
    </div>
  );
};
