const INSTALL_URL = "https://github.com/neelaxmi/Neelaxmi_helper/raw/refs/heads/main/focustube/neelaxmi-focustube-extension.zip";
const SUPPORT_EMAIL = "neelaxmi.support@gmail.com";
const DEMO_VIDEOS = [
{id:"a",title:"NEET Physics — Current Electricity One Shot",channel:"Approved NEET channel",duration:"2h 15m",result:"allow",resultLabel:"ALLOWED",steps:["Channel checked against approved allowlist — MATCH","Duration checked: 2h 15m is greater than 70 minutes","Direct allow — title is not even inspected"],explain:"Because the channel is approved and the video is longer than 70 minutes, FocusTube allows it immediately."},
{id:"b",title:"How to Become Successful in 7 Days",channel:"Unapproved channel",duration:"12m",result:"block",resultLabel:"BLOCKED",steps:["Channel checked against approved allowlist — NO MATCH","Video blocked immediately — no further checks run"],explain:"The channel isn't on the approved list, so FocusTube blocks the video at the very first step."},
{id:"c",title:"NEET Biology — Human Reproduction",channel:"Approved NEET channel",duration:"38m",result:"ai",resultLabel:"AI VERIFICATION",steps:["Channel checked against approved allowlist — MATCH","Duration checked: 38m is 70 minutes or less","Title checked against keyword dictionary — AMBIGUOUS","AI checks title, description and playlist context"],explain:"The approved channel's short video has an ambiguous title, so AI checks its context before deciding."}
];
const FEATURES = [
{icon:"🛡️",title:"Smart Channel Whitelist",text:"Only channels you've explicitly approved can show videos. Everything else is blocked by default."},
{icon:"🧠",title:"AI-Powered Ambiguous Title Verification",text:"When a title alone can't be classified confidently, AI checks title, description and playlist context."},
{icon:"🚫",title:"Distraction & Shorts Blocking",text:"Off-topic videos and distracting short-form content are filtered out automatically."},
{icon:"🎓",title:"Long Lecture Protection",text:"Full-length lectures from approved channels play without interruption."},
{icon:"🔒",title:"Strict Default Blocking",text:"If a video can't be confidently classified as educational, it stays blocked."},
{icon:"☁️",title:"Remote Configuration",text:"Approved channels, keywords and homepage banner can be centrally updated."},
{icon:"🎯",title:"Focused YouTube Experience",text:"A YouTube experience built around your syllabus, not your algorithm-driven feed."}
];
const TEAM = [
  {
    name: "Saksham",
    image: "../pictures/owner.jpeg",
    role: "Owner & Lead Developer",
    bio: "Leads the NEELAXMI platform and its product development."
  },
  {
    name: "Shreyas Raj Singh",
    image: "../pictures/shreyas.jpg",
    role: "Co-Owner",
    bio: "Part of the NEELAXMI leadership team; MBBS, Government Medical College."
  },
  {
    name: "Tanmay",
    image: "../pictures/tanmay.webp",
    role: "Co-Owner · Web Developer",
    bio: "Contributes to the web platform and the wider NEELAXMI ecosystem."
  },
  {
    name: "Arti Rajput",
    image: "../pictures/rasmalai.jpeg",
    role: "Manager",
    bio: "Supports coordination and management across the NEELAXMI team; BSc Nursing."
  },
  {
    name: "Mridul",
    image: "../pictures/owner.jpg",
    role: "Creator · Neelaxmi",
    bio: "Class 12 pass-out, NEET aspirant and coder building tools to make education free and accessible."
  }
];
const FAQ = [
{q:"What is NEELAXMI FocusTube?",a:"A free Chrome/Brave browser extension that filters YouTube for NEET UG aspirants."},
{q:"Is it designed for NEET aspirants?",a:"Yes. The default channel list, keyword dictionary and messaging are built around NEET UG Physics, Chemistry and Biology."},
{q:"Does it block every YouTube video?",a:"No. Videos from approved channels can play. Unapproved or uncertain videos are blocked."},
{q:"How does the channel whitelist work?",a:"Each approved channel is matched by its permanent channel ID, not by its name or handle."},
{q:"What happens when a video title is ambiguous?",a:"AI checks the title with description and playlist context. If uncertain or unavailable, the video stays blocked."},
{q:"Does FocusTube use AI?",a:"Only as a last step for ambiguous titles, using text context rather than analysing video or audio."},
{q:"Is the extension free?",a:"Yes, the extension is intended to be free to use."},
{q:"Which browsers are supported?",a:"Chrome and Brave on desktop. Most Android browsers do not currently support extensions."},
{q:"Is my browsing data collected?",a:"FocusTube reads YouTube video information to make filtering decisions. Review the privacy policy for details."}
];