import { motion } from "motion/react";
import type { AvatarConfiguration, AvatarState } from "@/lib/types";
import { cn } from "@/lib/utils";

const hairClass: Record<string, string> = {
  black: "avatar-hair-black", "dark brown": "avatar-hair-dark-brown", brown: "avatar-hair-brown",
  blonde: "avatar-hair-blonde", auburn: "avatar-hair-auburn", creative: "avatar-hair-creative",
};
const skinClass: Record<string, string> = { fair: "avatar-skin-fair", warm: "avatar-skin-warm", medium: "avatar-skin-medium", deep: "avatar-skin-deep" };
const eyeClass: Record<string, string> = { brown: "avatar-eye-brown", hazel: "avatar-eye-hazel", green: "avatar-eye-green", blue: "avatar-eye-blue", gray: "avatar-eye-gray" };
const clothingClass: Record<string, string> = { lavender: "avatar-clothing-lavender", blue: "avatar-clothing-blue", navy: "avatar-clothing-navy", green: "avatar-clothing-green", gray: "avatar-clothing-gray", gold: "avatar-clothing-gold", purple: "avatar-clothing-lavender" };

function Hair({ avatar }: { avatar: AvatarConfiguration }) {
  const long = ["shoulder", "long", "medium"].includes(avatar.hair.style);
  const curly = ["curly", "coily", "textured"].includes(avatar.hair.style) || avatar.hair.texture === "curly" || avatar.hair.texture === "coily";
  const short = avatar.hair.style === "short";
  return <g className={hairClass[avatar.hair.color] ?? "avatar-hair-black"}>
    {long && <path d="M77 101C70 50 95 19 150 19s81 32 73 83v89c-13 20-30 30-46 32l-8-61H129l-7 61c-19-3-35-13-46-32z" fill="currentColor" />}
    {!long && <path d={short ? "M84 93C76 47 104 22 150 22c46 0 72 26 66 71-14-18-33-29-57-31-28-2-50 8-75 31z" : "M78 105C70 51 97 20 150 20s80 31 72 85c-19-25-40-38-72-38s-54 13-72 38z"} fill="currentColor" />}
    {curly && Array.from({ length: 9 }).map((_, index) => <circle key={index} cx={88 + index * 15.5} cy={61 + (index % 2) * 10} r="18" fill="currentColor" />)}
    {avatar.hair.style === "wavy" && <path d="M82 76q18-24 35 0t35 0t35 0t31 0" fill="none" stroke="currentColor" strokeWidth="20" strokeLinecap="round" />}
  </g>;
}

function Glasses({ style }: { style: string }) {
  if (style === "none") return null;
  const round = style === "round" || style === "sunglasses";
  return <g className={style === "sunglasses" ? "avatar-glasses-dark" : "avatar-glasses"} fill={style === "sunglasses" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="4">
    {round ? <><circle cx="122" cy="115" r="18" /><circle cx="178" cy="115" r="18" /></> : <><rect x="101" y="99" width="42" height="31" rx={style === "rimless" ? 12 : 5} /><rect x="157" y="99" width="42" height="31" rx={style === "rimless" ? 12 : 5} /></>}
    <path d="M142 113h16M99 107l-14-5M201 107l14-5" fill="none" />
  </g>;
}

export function LayeredAvatar({ avatar, state = "idle", className }: { avatar: AvatarConfiguration; state?: AvatarState; className?: string }) {
  const faceRx = avatar.face.shape === "round" ? 59 : avatar.face.shape === "square" ? 51 : avatar.face.shape === "heart" ? 56 : 53;
  const faceRy = avatar.face.shape === "round" ? 62 : 72;
  const eyeScale = avatar.face.eyeSize === "large" ? 1.18 : avatar.face.eyeSize === "small" ? .84 : 1;
  const bodyScale = avatar.body.build === "strong" || avatar.body.shape === "broad" ? 1.1 : avatar.body.build === "light" || avatar.body.shape === "slim" ? .9 : 1;
  const heightY = avatar.body.height === "tall" ? -5 : avatar.body.height === "petite" ? 7 : 0;
  const mouthOpen = state === "speaking";
  const smile = ["friendly", "happy", "excited"].includes(avatar.expression);
  const glasses = avatar.eyes.glasses !== "none" ? avatar.eyes.glasses : avatar.accessories.includes("glasses") ? "round" : avatar.accessories.includes("sunglasses") ? "sunglasses" : "none";
  const bgClass = `avatar-bg-${avatar.background.color.replace(" ", "-")}`;

  return <motion.div layout className={cn("relative aspect-square overflow-hidden rounded-[inherit]", bgClass, className)} aria-label={`${avatar.name}, ${state}`}>
    {avatar.background.style === "professional" && <div className="avatar-office absolute inset-0" />}
    {avatar.background.style === "simple environment" && <div className="avatar-environment absolute inset-0" />}
    {avatar.background.style === "soft gradient" && <div className="avatar-soft-gradient absolute inset-0" />}
    <motion.svg viewBox="0 0 300 300" className="relative h-full w-full" animate={state === "listening" ? { scale: [1, 1.025, 1] } : state === "processing" ? { rotate: [0, -1.5, 1.5, 0] } : state === "translating" ? { y: [0, -4, 0] } : { y: [0, -2, 0] }} transition={{ duration: state === "idle" ? 3.2 : 1.1, repeat: Infinity, ease: "easeInOut" }}>
      <defs><pattern id={`pattern-${avatar.id}`} width="18" height="18" patternUnits="userSpaceOnUse"><path d="M0 9h18M9 0v18" className="avatar-pattern" strokeWidth="2" /></pattern></defs>
      <g transform={`translate(0 ${heightY}) scale(${bodyScale} 1) translate(${150 - 150 * bodyScale} 0)`}>
        <path d="M47 300c5-67 41-101 103-101s98 34 103 101z" className={clothingClass[avatar.clothing.color] ?? "avatar-clothing-blue"} fill="currentColor" />
        {avatar.clothing.style === "formal" && <><path d="M98 212l52 68 52-68-25-11h-54z" className="avatar-formal" fill="currentColor" /><path d="M143 222h14l8 63-15 13-15-13z" className="avatar-tie" fill="currentColor" /></>}
        {avatar.clothing.style === "hoodie" && <path d="M91 218q59-40 118 0l-17 33q-42-24-84 0z" fill="none" className="avatar-clothing-detail" stroke="currentColor" strokeWidth="8" />}
        {avatar.clothing.style === "traditional" && <path d="M100 216q50 25 100 0M150 220v79" className="avatar-traditional" fill="none" stroke="currentColor" strokeWidth="6" />}
        {avatar.clothing.pattern !== "solid" && <path d="M49 300c5-66 40-98 101-98s96 32 101 98z" fill={`url(#pattern-${avatar.id})`} opacity=".38" />}
      </g>
      <g className={skinClass[avatar.skinTone] ?? "avatar-skin-warm"}>
        <rect x="132" y="177" width="36" height="51" rx="18" fill="currentColor" />
        <ellipse cx="91" cy="128" rx="13" ry="21" fill="currentColor" /><ellipse cx="209" cy="128" rx="13" ry="21" fill="currentColor" />
        <ellipse cx="150" cy="122" rx={faceRx} ry={faceRy} fill="currentColor" />
        {avatar.face.jaw === "angular" && <path d="M101 148l19 37 30 13 30-13 19-37-14 47-35 21-35-21z" fill="currentColor" />}
        {avatar.face.cheeks !== "defined" && <><ellipse cx="111" cy="147" rx="17" ry="8" className="avatar-cheek" fill="currentColor" /><ellipse cx="189" cy="147" rx="17" ry="8" className="avatar-cheek" fill="currentColor" /></>}
      </g>
      <Hair avatar={avatar} />
      <g transform={`translate(122 116) scale(${eyeScale}) translate(-122 -116)`}>
        <path d={avatar.face.eyes === "round" ? "M106 115q16-18 32 0-16 18-32 0" : avatar.face.eyes === "deep-set" ? "M105 118q17-12 34-2" : "M105 116q17-15 34 0-17 11-34 0"} className="avatar-eye-white" fill="currentColor" />
        <circle cx="122" cy="115" r="7" className={eyeClass[avatar.eyes.color] ?? "avatar-eye-brown"} fill="currentColor" /><circle cx="122" cy="115" r="3" className="avatar-pupil" fill="currentColor" />
      </g>
      <g transform={`translate(178 116) scale(${eyeScale}) translate(-178 -116)`}>
        <path d={avatar.face.eyes === "round" ? "M162 115q16-18 32 0-16 18-32 0" : avatar.face.eyes === "deep-set" ? "M161 116q17-12 34 2" : "M161 116q17-15 34 0-17 11-34 0"} className="avatar-eye-white" fill="currentColor" />
        <circle cx="178" cy="115" r="7" className={eyeClass[avatar.eyes.color] ?? "avatar-eye-brown"} fill="currentColor" /><circle cx="178" cy="115" r="3" className="avatar-pupil" fill="currentColor" />
      </g>
      <path d={avatar.face.brows === "arched" ? "M103 92q19-15 38 0M159 92q19-15 38 0" : avatar.face.brows === "bold" ? "M103 94q19-9 38 0M159 94q19-9 38 0" : avatar.face.brows === "straight" ? "M104 94h36M160 94h36" : "M104 95q18-8 36 0M160 95q18-8 36 0"} className={hairClass[avatar.eyes.browColor ?? avatar.hair.color] ?? "avatar-hair-black"} fill="none" stroke="currentColor" strokeWidth={avatar.face.brows === "bold" ? 7 : 4} strokeLinecap="round" />
      <path d={avatar.face.nose === "button" ? "M144 133q6 10 13 0" : avatar.face.nose === "defined" ? "M150 119l-7 27 15 1" : "M149 121q-5 21 7 24"} className="avatar-feature" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      {mouthOpen ? <motion.path d="M132 163q18-13 36 0-18 26-36 0" className="avatar-mouth" fill="currentColor" stroke="currentColor" strokeWidth={avatar.face.mouth === "full" ? 6 : 4} strokeLinecap="round" animate={{ scaleY: [0.6, 1.25, .75, 1.1, .6] }} transition={{ duration: .45, repeat: Infinity }} /> : <path d={smile ? "M130 160q20 20 40 0" : avatar.face.mouth === "wide" ? "M126 163q24 8 48 0" : "M135 163q15 8 30 0"} className="avatar-mouth" fill="none" stroke="currentColor" strokeWidth={avatar.face.mouth === "full" ? 6 : 4} strokeLinecap="round" />}
      <Glasses style={glasses} />
      {avatar.facialDetails.freckles && <g className="avatar-freckle" fill="currentColor">{[0,1,2,3,4,5].map(i => <circle key={i} cx={111 + (i % 3) * 8 + (i > 2 ? 52 : 0)} cy={140 + (i % 2) * 4} r="1.5" />)}</g>}
      {avatar.facialDetails.beautyMark && <circle cx="181" cy="151" r="2.3" className="avatar-hair-dark-brown" fill="currentColor" />}
      {avatar.facialDetails.facialHair !== "none" && <path d={avatar.facialDetails.facialHair === "moustache" ? "M134 153q16-8 32 0-16 11-32 0" : avatar.facialDetails.facialHair === "beard" ? "M109 150q8 57 41 61 33-4 41-61-12 47-41 45-29 2-41-45" : "M123 180q27 19 54 0"} className={hairClass[avatar.hair.color] ?? "avatar-hair-black"} fill="currentColor" opacity=".86" />}
      {(avatar.accessories.includes("earrings") || avatar.earrings === "stud") && <g className="avatar-jewelry" fill="currentColor"><circle cx="89" cy="145" r="6"/><circle cx="211" cy="145" r="6"/></g>}
      {avatar.earrings === "hoops" && <g className="avatar-jewelry" fill="none" stroke="currentColor" strokeWidth="4"><circle cx="89" cy="153" r="10"/><circle cx="211" cy="153" r="10"/></g>}
      {avatar.earrings === "drops" && <g className="avatar-jewelry" fill="currentColor"><path d="M89 144l-7 19 7 7 7-7zM211 144l-7 19 7 7 7-7z"/></g>}
      {avatar.accessories.includes("necklace") && <path d="M119 216q31 27 62 0" className="avatar-jewelry" fill="none" stroke="currentColor" strokeWidth="4" />}
      {avatar.accessories.includes("cap") && <g className="avatar-cap" fill="currentColor"><path d="M82 65q68-58 136 0v18H82z"/><path d="M150 75q57-2 79 14-54 8-79 0z"/></g>}
      {avatar.accessories.includes("headphones") && <path d="M78 123V91q0-67 72-67t72 67v32M79 118h16v47H79zM205 118h16v47h-16z" className="avatar-headphones" fill="none" stroke="currentColor" strokeWidth="10" />}
      {avatar.accessories.includes("watch") && <rect x="237" y="254" width="17" height="25" rx="5" className="avatar-watch" fill="currentColor" />}
    </motion.svg>
    {state !== "idle" && <motion.div className="pointer-events-none absolute inset-4 rounded-full border-2 border-primary/45" animate={{ scale: [0.92, 1.06], opacity: [.8, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />}
  </motion.div>;
}