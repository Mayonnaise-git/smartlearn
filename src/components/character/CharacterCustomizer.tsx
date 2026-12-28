'use client';

import React, { useState } from 'react';
import {
  PixelCharacter,
  CharacterConfig,
  DEFAULT_CHARACTER,
  SKIN_TONE_OPTIONS,
  HAIR_COLOR_OPTIONS,
  EYE_COLOR_OPTIONS,
  EXPRESSION_OPTIONS,
  MALE_HAIR_STYLES,
  FEMALE_HAIR_STYLES,
  Gender,
  SkinTone,
  HairColor,
  EyeColor,
  Expression,
  MaleHairStyle,
  FemaleHairStyle,
} from './PixelCharacter';
import { Lock, Sparkles, UserCheck, Shield } from 'lucide-react';

interface CharacterCustomizerProps {
  onConfirm: (config: CharacterConfig) => void;
  initial?: CharacterConfig;
}

export function CharacterCustomizer({ onConfirm, initial = DEFAULT_CHARACTER }: CharacterCustomizerProps) {
  const [config, setConfig] = useState<CharacterConfig>({
    ...DEFAULT_CHARACTER,
    ...initial,
  });

  const [activeTab, setActiveTab] = useState<'face' | 'hair' | 'skin' | 'attire'>('face');

  const update = (patch: Partial<CharacterConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      if (patch.gender && patch.gender !== prev.gender) {
        next.hairStyle = patch.gender === 'male' ? 'short' : 'bob';
      }
      return next;
    });
  };

  const hairStyles = config.gender === 'male' ? MALE_HAIR_STYLES : FEMALE_HAIR_STYLES;

  return (
    <div
      className="p-4 sm:p-6 rounded-none relative overflow-hidden flex flex-col gap-5 text-amber-100"
      style={{
        background: 'linear-gradient(180deg, #3a2719 0%, #20130a 100%)',
        boxShadow:
          'inset 0 0 0 4px #78502d, inset 0 0 0 8px #180d06, 0 16px 40px rgba(0,0,0,0.8)',
        border: '3px solid #ab7a46',
      }}
    >
      {/* Frame Header */}
      <div className="relative text-center border-b-2 border-[#664326] pb-3">
        <div className="flex items-center justify-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span
            className="text-[9px] sm:text-[10px] text-amber-300 uppercase tracking-widest"
            style={{
              fontFamily: "'Press Start 2P', monospace",
              textShadow: '2px 2px 0 #120a04, 0 0 12px rgba(251,191,36,0.5)',
            }}
          >
            Pixel Student Wardrobe
          </span>
          <Sparkles className="w-4 h-4 text-amber-400" />
        </div>
        <h2
          className="text-sm sm:text-base text-yellow-300 mt-1"
          style={{
            fontFamily: "'Press Start 2P', monospace",
            textShadow: '2px 2px 0 #120a04',
          }}
        >
          Character Customization
        </h2>
        <p className="text-[10px] text-amber-200/70 mt-1">
          Customize your face & skin. Attire is automatically prescribed PLMUN uniform.
        </p>
      </div>

      {/* Main Preview & Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Character Stage & Retro PLMUN Campus Backdrop (5 cols) */}
        <div
          className="md:col-span-5 flex flex-col items-center justify-between p-4 relative overflow-hidden"
          style={{
            background: 'linear-gradient(180deg, #1b3654 0%, #0d1620 100%)',
            boxShadow: 'inset 0 0 0 2px #44617c, inset 0 0 18px rgba(0,0,0,0.65)',
            border: '2px solid #1a2733',
          }}
        >
          {/* Retro 16-bit Pixelated PLMUN Campus Backdrop */}
          <img
            src="/images/character/wardrobe-plmun-bg.webp?v=2"
            alt="Retro pixel-art Pamantasan ng Lungsod ng Muntinlupa campus"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-90"
            style={{ imageRendering: 'pixelated' }}
          />
          {/* Subtle top/bottom RPG vignette so controls & character stay crisp and readable */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(11,19,29,0.72) 0%, rgba(11,19,29,0.14) 36%, rgba(11,19,29,0.22) 66%, rgba(11,19,29,0.88) 100%)',
            }}
          />

          {/* Gender Selector Badge */}
          <div className="relative z-10 w-full flex items-center justify-between gap-2 mb-2">
            <span
              className="text-[8px] text-sky-200 uppercase tracking-wider drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Model Variant
            </span>
            <div className="flex items-center gap-1">
              {(['male', 'female'] as Gender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => update({ gender: g })}
                  aria-pressed={config.gender === g}
                  className={`min-h-[42px] min-w-[88px] px-3 py-2 text-[10px] sm:text-[11px] font-bold uppercase transition-all flex items-center justify-center gap-1.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d1620] ${
                    config.gender === g
                      ? 'bg-amber-500 text-amber-950 font-extrabold'
                      : 'bg-[#152330]/90 text-sky-200 hover:text-white'
                  }`} 
                  style={{
                    fontFamily: "'Press Start 2P', monospace",
                    boxShadow: config.gender === g ? 'inset 0 0 0 1px #fef08a' : 'inset 0 0 0 1px #2a3d50',
                  }}
                >
                  <span aria-hidden="true">{g === 'male' ? '♂' : '♀'}</span>
                  <span>{g === 'male' ? 'Boy' : 'Girl'}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Character Canvas Stage (grounded on wooden pedestal in front of PLMUN) */}
          <div className="relative z-10 my-3 flex flex-col items-center">
            {/* Soft warm rim glow behind character */}
            <div className="pointer-events-none absolute inset-4 rounded-full blur-2xl bg-amber-300/20" />
            <PixelCharacter config={config} size={0.62} animate className="relative z-10 drop-shadow-[0_4px_6px_rgba(0,0,0,0.55)]" />

            {/* Grounded shadow oval right under shoes */}
            <div className="relative z-10 -mt-2 h-2.5 w-24 rounded-full bg-black/50 blur-[1px]" />

            {/* Wooden Platform block underneath */}
            <div
              className="w-36 h-4 -mt-1 flex items-center justify-center relative z-0"
              style={{
                background: 'linear-gradient(180deg, #8a5c34 0%, #4b3019 100%)',
                boxShadow: '0 4px 0 #180d06, inset 0 1px 0 #b8824d',
                border: '1px solid #2a1b10',
              }}
            >
              <div className="w-full h-1 bg-amber-300/25 absolute top-0" />
            </div>
          </div>

          {/* Uniform Preset Status Card */}
          <div
            className="relative z-10 w-full p-2.5 flex items-center gap-2 rounded-none mt-2 backdrop-blur-[1px]"
            style={{
              background: 'rgba(20, 11, 5, 0.90)',
              boxShadow: 'inset 0 0 0 1px #78502d',
            }}
          >
            <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="flex flex-col text-left">
              <span
                className="text-[8px] text-emerald-300 flex items-center gap-1 font-bold"
                style={{ fontFamily: "'Press Start 2P', monospace" }}
              >
                <Lock className="w-2.5 h-2.5 text-amber-400" /> Prescribed Attire
              </span>
              <span className="text-[9px] text-amber-200/80 mt-0.5 leading-tight">
                {config.gender === 'male'
                  ? 'PLMUN White Polo + Olive Trousers + ID'
                  : 'PLMUN White Blouse + Green Bow & Skirt + ID'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Customization Controls (7 cols) */}
        <div className="md:col-span-7 flex flex-col gap-3">
          {/* Style Tab Navigation */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-[#1a0f07] border border-[#523720]">
            {[
              { id: 'face', label: 'Face & Expression', icon: '👤' },
              { id: 'hair', label: 'Hair Style', icon: '💇' },
              { id: 'skin', label: 'Skin Tone', icon: '🎨' },
              { id: 'attire', label: 'PLMUN Uniform', icon: '👔' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2 px-1 text-center transition-all flex flex-col items-center gap-0.5 ${
                  activeTab === tab.id
                    ? 'bg-[#6b4728] text-yellow-300 font-bold'
                    : 'bg-[#29180c] text-amber-200/60 hover:text-amber-100 hover:bg-[#3d2413]'
                }`}
                style={{
                  fontFamily: "'Press Start 2P', monospace",
                  fontSize: '7px',
                  boxShadow: activeTab === tab.id ? 'inset 0 0 0 1px #d97706' : 'none',
                }}
              >
                <span className="text-xs">{tab.icon}</span>
                <span className="truncate max-w-full">{tab.label.split(' ')[0]}</span>
              </button>
            ))}
          </div>

          {/* Tab Content Box */}
          <div
            className="p-3 sm:p-4 min-h-[260px] flex flex-col justify-between"
            style={{
              background: '#1f130b',
              boxShadow: 'inset 0 0 0 2px #442a15',
              border: '1px solid #120904',
            }}
          >
            {/* Tab 1: Face & Expression */}
            {activeTab === 'face' && (
              <div className="flex flex-col gap-4">
                {/* Eye Color */}
                <div className="flex flex-col gap-1.5">
                  <label
                    className="text-[8px] text-amber-300 uppercase tracking-wider flex items-center justify-between"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    <span>Eye Iris Color</span>
                    <span className="text-amber-400/60 font-mono">
                      {EYE_COLOR_OPTIONS.find((e) => e.id === config.eyeColor)?.label || 'Dark Obsidian'}
                    </span>
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {EYE_COLOR_OPTIONS.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        title={e.label}
                        onClick={() => update({ eyeColor: e.id as EyeColor })}
                        className={`aspect-square flex items-center justify-center p-1 transition-all ${
                          config.eyeColor === e.id
                            ? 'ring-2 ring-yellow-300 scale-110'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                        style={{
                          backgroundColor: e.color,
                          boxShadow: 'inset 0 0 0 1px #000',
                        }}
                      >
                        {config.eyeColor === e.id && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Expression / Face Feature */}
                <div className="flex flex-col gap-1.5">
                  <label
                    className="text-[8px] text-amber-300 uppercase tracking-wider"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    Facial Expression
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {EXPRESSION_OPTIONS.map((exp) => (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => update({ expression: exp.id as Expression })}
                        className={`py-2 px-2 flex items-center gap-2 transition-all ${
                          config.expression === exp.id
                            ? 'bg-[#78502d] text-yellow-300 font-bold'
                            : 'bg-[#2a1a0f] text-amber-200/60 hover:text-white'
                        }`}
                        style={{
                          fontFamily: "'Press Start 2P', monospace",
                          fontSize: '8px',
                          boxShadow:
                            config.expression === exp.id
                              ? 'inset 0 0 0 1px #fbbf24'
                              : 'inset 0 0 0 1px #3a2414',
                        }}
                      >
                        <span className="text-sm">{exp.icon}</span>
                        <span>{exp.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Hair Style & Color */}
            {activeTab === 'hair' && (
              <div className="flex flex-col gap-4">
                {/* Hair Color */}
                <div className="flex flex-col gap-1.5">
                  <label
                    className="text-[8px] text-amber-300 uppercase tracking-wider flex items-center justify-between"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    <span>Hair Color Palette</span>
                    <span className="text-amber-400/60 font-mono">
                      {HAIR_COLOR_OPTIONS.find((h) => h.id === config.hairColor)?.label}
                    </span>
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {HAIR_COLOR_OPTIONS.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        title={h.label}
                        onClick={() => update({ hairColor: h.id as HairColor })}
                        className={`aspect-square flex items-center justify-center p-1 transition-all ${
                          config.hairColor === h.id
                            ? 'ring-2 ring-yellow-300 scale-110'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                        style={{
                          backgroundColor: h.color,
                          boxShadow: 'inset 0 0 0 1px #000',
                        }}
                      >
                        {config.hairColor === h.id && <div className="w-1.5 h-1.5 bg-yellow-300" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hair Style */}
                <div className="flex flex-col gap-1.5">
                  <label
                    className="text-[8px] text-amber-300 uppercase tracking-wider"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    Hair Cut / Style
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {hairStyles.map((hs) => (
                      <button
                        key={hs.id}
                        type="button"
                        onClick={() =>
                          update({ hairStyle: hs.id as MaleHairStyle | FemaleHairStyle })
                        }
                        className={`py-2 px-2 flex flex-col items-center gap-1 transition-all ${
                          config.hairStyle === hs.id
                            ? 'bg-[#78502d] text-yellow-300 font-bold'
                            : 'bg-[#2a1a0f] text-amber-200/60 hover:text-white'
                        }`}
                        style={{
                          fontFamily: "'Press Start 2P', monospace",
                          fontSize: '8px',
                          boxShadow:
                            config.hairStyle === hs.id
                              ? 'inset 0 0 0 1px #fbbf24'
                              : 'inset 0 0 0 1px #3a2414',
                        }}
                      >
                        <span className="text-base">{hs.icon}</span>
                        <span>{hs.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Skin Tone */}
            {activeTab === 'skin' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label
                    className="text-[8px] text-amber-300 uppercase tracking-wider"
                    style={{ fontFamily: "'Press Start 2P', monospace" }}
                  >
                    Student Skin Color
                  </label>
                  <div className="grid grid-cols-5 gap-2.5">
                    {SKIN_TONE_OPTIONS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => update({ skinTone: s.id as SkinTone })}
                        className={`flex flex-col items-center gap-2 p-2 transition-all ${
                          config.skinTone === s.id
                            ? 'bg-[#78502d] ring-2 ring-yellow-300'
                            : 'bg-[#2a1a0f] opacity-70 hover:opacity-100'
                        }`}
                      >
                        <div
                          className="w-full aspect-square border border-black"
                          style={{ backgroundColor: s.color, imageRendering: 'pixelated' }}
                        />
                        <span
                          className="text-[7px] text-center text-amber-200/80 truncate w-full"
                          style={{ fontFamily: "'Press Start 2P', monospace" }}
                        >
                          {s.label.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Mandatory PLMUN Attire Showcase */}
            {activeTab === 'attire' && (
              <div className="flex flex-col gap-3">
                <div
                  className="p-3 bg-[#150c06] border border-[#5a3a20] flex items-start gap-3"
                >
                  <div className="p-2 bg-emerald-950/80 border border-emerald-500/40 text-emerald-400">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col">
                    <span
                      className="text-[9px] text-lime-300 font-bold flex items-center gap-1.5"
                      style={{ fontFamily: "'Press Start 2P', monospace" }}
                    >
                      <Lock className="w-3 h-3 text-amber-400" /> Prescribed PLMUN Uniform
                    </span>
                    <p className="text-[10px] text-amber-200/80 mt-1 leading-relaxed">
                      Per university student handbook policy, student attire is automatically set to the official <strong>Pamantasan ng Lungsod ng Muntinlupa</strong> prescribed uniform:
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[9px] text-amber-200/90 font-mono">
                  <div className="p-2.5 bg-[#25170d] border border-[#482c18] flex flex-col gap-1">
                    <span className="text-amber-300 font-bold">♂ Male Prescribed:</span>
                    <span>• White Polo Shirt & Collar</span>
                    <span>• Official PLMUN ID Lanyard</span>
                    <span>• Olive / Khaki Trousers</span>
                    <span>• Black Leather Shoes</span>
                  </div>

                  <div className="p-2.5 bg-[#25170d] border border-[#482c18] flex flex-col gap-1">
                    <span className="text-amber-300 font-bold">♀ Female Prescribed:</span>
                    <span>• White Blouse & Green Bow Ribbon</span>
                    <span>• Official PLMUN ID Lanyard</span>
                    <span>• Olive / Khaki A-Line Skirt</span>
                    <span>• Black Shoes</span>
                  </div>
                </div>
              </div>
            )}

            {/* Footer Tip */}
            <p className="text-center text-[8px] text-amber-400/50 mt-2">
              Student Character Wardrobe · SmartLearn PLMUN Student Portal
            </p>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <button
        type="button"
        onClick={() => onConfirm(config)}
        className="w-full py-3 mt-1 font-bold text-xs text-[#201004] bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-500 uppercase tracking-widest transition-all hover:brightness-110 active:translate-y-0.5"
        style={{
          fontFamily: "'Press Start 2P', monospace",
          boxShadow: '0 4px 0 #78350f, 0 6px 0 #180d06, inset 0 2px 0 #fef08a',
          imageRendering: 'pixelated',
        }}
      >
        ▶ Confirm & Apply Student Avatar
      </button>
    </div>
  );
}
