export const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap');

*{box-sizing:border-box;margin:0;padding:0;}
html,body{
  height:100%;
  font-family:'DM Sans',sans-serif;
  background:#FFF8F0;
  color:#1A1209;
  font-size:15px;
  line-height:1.6;
  -webkit-font-smoothing:antialiased;
}
.serif{font-family:'Playfair Display',serif;}
::-webkit-scrollbar{width:5px;}
::-webkit-scrollbar-track{background:#FFF8F0;}
::-webkit-scrollbar-thumb{background:#E8C9A8;border-radius:5px;}

/* ── ANIMATIONS ── */
@keyframes fu{from{opacity:0;transform:translateY(12px);}to{opacity:1;transform:translateY(0);}}
@keyframes fi{from{opacity:0;}to{opacity:1;}}
@keyframes pulse{0%,100%{opacity:1;}50%{opacity:.45;}}
@keyframes ripple{0%{transform:scale(1);opacity:.5;}100%{transform:scale(2.4);opacity:0;}}
@keyframes slideUp{from{transform:translateY(100%);opacity:0;}to{transform:translateY(0);opacity:1;}}
@keyframes spin{to{transform:rotate(360deg);}}
@keyframes shimmer{0%{background-position:-200% 0;}100%{background-position:200% 0;}}
.fu{animation:fu .35s ease both;}
.fi{animation:fi .25s ease both;}

/* ── BUTTONS ── */
.btn-primary{
  background:#E8541A;
  color:#fff;
  border:none;
  padding:14px 28px;
  border-radius:12px;
  font-family:'DM Sans',sans-serif;
  font-weight:600;
  font-size:15px;
  cursor:pointer;
  transition:all .2s;
  letter-spacing:.1px;
  box-shadow:0 4px 14px rgba(232,84,26,.28);
}
.btn-primary:hover{background:#C4420E;transform:translateY(-1px);box-shadow:0 6px 20px rgba(232,84,26,.36);}
.btn-primary:disabled{opacity:.45;cursor:not-allowed;transform:none;box-shadow:none;}

.btn-secondary{
  background:#fff;
  color:#E8541A;
  border:2px solid #E8541A;
  padding:13px 26px;
  border-radius:12px;
  font-family:'DM Sans',sans-serif;
  font-weight:600;
  font-size:15px;
  cursor:pointer;
  transition:all .2s;
}
.btn-secondary:hover{background:#FFF3EE;}

.btn-ghost{
  background:transparent;
  color:#6B4F3A;
  border:1.5px solid #E0C8B0;
  padding:13px 24px;
  border-radius:12px;
  font-family:'DM Sans',sans-serif;
  font-weight:500;
  font-size:14px;
  cursor:pointer;
  transition:all .2s;
}
.btn-ghost:hover{border-color:#C4926A;background:#FFF3E8;}

.btn-danger{
  background:#fff;
  color:#E53935;
  border:1.5px solid #FFCDD2;
  padding:12px 22px;
  border-radius:12px;
  font-family:'DM Sans',sans-serif;
  font-weight:500;
  font-size:14px;
  cursor:pointer;
  transition:all .2s;
}
.btn-danger:hover{background:#FFEBEE;border-color:#E53935;}

.btn-green{
  background:#1A8F6B;
  color:#fff;
  border:none;
  padding:14px 28px;
  border-radius:12px;
  font-family:'DM Sans',sans-serif;
  font-weight:600;
  font-size:15px;
  cursor:pointer;
  transition:all .2s;
  box-shadow:0 4px 14px rgba(26,143,107,.22);
}
.btn-green:hover{background:#157A5B;transform:translateY(-1px);}

.btn-purple{
  background:#6B3FA0;
  color:#fff;
  border:none;
  padding:14px 28px;
  border-radius:12px;
  font-family:'DM Sans',sans-serif;
  font-weight:600;
  font-size:15px;
  cursor:pointer;
  transition:all .2s;
  box-shadow:0 4px 14px rgba(107,63,160,.22);
}
.btn-purple:hover{background:#5A3488;transform:translateY(-1px);}

.btn-blue{
  background:#1565C0;
  color:#fff;
  border:none;
  padding:14px 28px;
  border-radius:12px;
  font-family:'DM Sans',sans-serif;
  font-weight:600;
  font-size:15px;
  cursor:pointer;
  transition:all .2s;
  box-shadow:0 4px 14px rgba(21,101,192,.22);
}
.btn-blue:hover{background:#0D47A1;transform:translateY(-1px);}

/* ── INPUTS ── */
.input{
  background:#fff;
  border:1.5px solid #E8D5C0;
  border-radius:12px;
  padding:13px 16px;
  color:#1A1209;
  font-family:'DM Sans',sans-serif;
  font-size:15px;
  width:100%;
  outline:none;
  transition:all .2s;
}
.input:focus{border-color:#E8541A;box-shadow:0 0 0 3px rgba(232,84,26,.1);}
.input::placeholder{color:#C4A882;}

.select{
  background:#fff;
  border:1.5px solid #E8D5C0;
  border-radius:12px;
  padding:13px 16px;
  color:#1A1209;
  font-family:'DM Sans',sans-serif;
  font-size:15px;
  width:100%;
  outline:none;
  cursor:pointer;
  transition:border-color .2s;
}
.select:focus{border-color:#E8541A;}

/* ── CARDS ── */
.card{
  background:#fff;
  border:1px solid #F0E4D4;
  border-radius:16px;
  box-shadow:0 2px 12px rgba(100,60,20,.06);
}
.card-flat{
  background:#fff;
  border:1px solid #F0E4D4;
  border-radius:16px;
}
.card-tinted{
  background:#FFF8F0;
  border:1px solid #F0E4D4;
  border-radius:16px;
}

/* ── LABELS ── */
.lbl{
  font-size:12px;
  color:#A8876E;
  letter-spacing:.7px;
  text-transform:uppercase;
  display:block;
  margin-bottom:8px;
  font-weight:500;
}

/* ── BADGES ── */
.bdg{display:inline-flex;align-items:center;font-size:12px;font-weight:600;padding:4px 12px;border-radius:20px;white-space:nowrap;}
.bg-saffron{background:#FFF0E8;color:#E8541A;border:1.5px solid #FFCBA8;}
.bg-green  {background:#E8F5EF;color:#1A8F6B;border:1.5px solid #A8DFC9;}
.bg-blue   {background:#E8F0FB;color:#1565C0;border:1.5px solid #AABFE8;}
.bg-orange {background:#FFF3E0;color:#E65100;border:1.5px solid #FFCC80;}
.bg-red    {background:#FFEBEE;color:#C62828;border:1.5px solid #FFCDD2;}
.bg-purple {background:#F3E8FB;color:#6B3FA0;border:1.5px solid #D4A8F0;}
.bg-gray   {background:#F5F0EB;color:#6B4F3A;border:1.5px solid #E0C8B0;}
.bg-gold   {background:#FFF8E1;color:#D4841A;border:1.5px solid #FFE082;}

/* ── DIVIDER ── */
.hr{border:none;border-top:1.5px solid #F0E4D4;margin:16px 0;}

/* ── SPINNER ── */
.spinner{width:26px;height:26px;border:3px solid #F0E4D4;border-top-color:#E8541A;border-radius:50%;animation:spin .7s linear infinite;margin:0 auto;}

/* ── SECTION HEADING ── */
.section-title{font-size:18px;font-weight:600;color:#1A1209;margin-bottom:16px;}

/* ── TABLE HEADER ── */
.th{font-size:12px;color:#A8876E;letter-spacing:.7px;text-transform:uppercase;font-weight:600;padding:14px 16px;text-align:left;border-bottom:1.5px solid #F0E4D4;white-space:nowrap;}
.td{padding:13px 16px;border-bottom:1px solid #FBF3EB;vertical-align:middle;}

/* ── CATEGORY CHIP ── */
.chip{padding:7px 16px;border-radius:22px;border:1.5px solid;font-size:13px;font-family:'DM Sans',sans-serif;font-weight:500;cursor:pointer;transition:all .2s;white-space:nowrap;}
.chip-active{background:#E8541A;color:#fff;border-color:#E8541A;}
.chip-idle{background:#fff;color:#6B4F3A;border-color:#E8D5C0;}
.chip-idle:hover{border-color:#E8541A;color:#E8541A;}

/* ── RESPONSIVE UTILITIES ─────────────────────────────────── */
@media (max-width: 768px) {
  .hide-mobile { display: none !important; }
  .full-mobile { width: 100% !important; }
}
@media (min-width: 769px) {
  .hide-desktop { display: none !important; }
}
`;

export const TABLES = Array.from(
  { length: 20 },
  (_, i) => `T${String(i + 1).padStart(2, "0")}`,
);
