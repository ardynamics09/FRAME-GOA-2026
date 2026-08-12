import { useMemo, useRef, useState, useEffect } from "react";
import html2canvas from "html2canvas";
import { QRCodeSVG } from "qrcode.react";
import heic2any from "heic2any";
import * as faceapi from "@vladmandic/face-api";
import "./App.css";

const BUILDER_TITLES = [
  "THE SHIPPER",
  "THE SYSTEMS ALCHEMIST",
  "THE PRODUCT HACKER",
  "THE CODE ARCHITECT",
  "THE BUILD MACHINE",
  "THE STACK WIZARD",
  "THE PROTOTYPE PILOT",
  "THE DIGITAL NOMAD",
];

function generateBuilderId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  let id = "HH26-";

  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }

  return id;
}

function getBuilderTitle(role = "") {
  const value = role.toLowerCase();

  if (value.includes("product")) return "THE PRODUCT HACKER";
  if (value.includes("data")) return "THE DATA ALCHEMIST";
  if (value.includes("frontend")) return "THE INTERFACE BUILDER";
  if (value.includes("backend")) return "THE SYSTEMS ALCHEMIST";
  if (value.includes("ai") || value.includes("ml"))
    return "THE MODEL TAMER";
  if (value.includes("design"))
    return "THE EXPERIENCE ARCHITECT";
  if (value.includes("founder"))
    return "THE SHIPPER";
  if (value.includes("developer"))
    return "THE CODE ARCHITECT";

  return BUILDER_TITLES[
    Math.floor(Math.random() * BUILDER_TITLES.length)
  ];
}


const shareCredential = async (credential) => {
  const shareData = {
    title: "My Hacker House Goa 2026 Builder Credential",
    text: `I just created my Hacker House Goa 2026 Builder Credential ⚡ #FrameInGoa`,
    url: window.location.href,
  };

  try {
    if (navigator.share) {
      await navigator.share(shareData);
      return;
    }

    const shareText =
      `${shareData.text}\n${shareData.url}`;

    await navigator.clipboard.writeText(shareText);

    alert("Share link copied! You can paste it anywhere.");
  } catch (error) {
    if (error?.name === "AbortError") {
      return;
    }

    try {
      const shareText =
        `${shareData.text}\n${shareData.url}`;

      await navigator.clipboard.writeText(shareText);

      alert("Share link copied!");
    } catch {
      alert("Unable to share right now. Please copy the link manually.");
    }
  }
};


function App() {
  const [step, setStep] = useState("upload");
  const [format, setFormat] = useState("card");
  const [modelsLoaded, setModelsLoaded] = useState(false);

  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';
        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        setModelsLoaded(true);
      } catch (e) {
        console.error("Error loading face-api models", e);
      }
    };
    loadModels();
  }, []);

  const [photo, setPhoto] = useState(null);
  const [rawPhoto, setRawPhoto] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [dragging, setDragging] = useState(false);
  const [faceError, setFaceError] = useState("");

  const [form, setForm] = useState({
    name: "",
    nickname: "",
    role: "",
    github: "",
    linkedin: "",
    twitter: "",
    group: "",
    members: "",
  });

  const [builderId, setBuilderId] = useState("");
  const [builderTitle, setBuilderTitle] = useState("");

  const passRef = useRef(null);

  const updateForm = (field, value) => {
    setForm((old) => ({
      ...old,
      [field]: value,
    }));
  };

  /* =========================
     PHOTO ZOOM & CROP ENGINE
  ========================= */

  const applyZoomToPhoto = (dataUrl, zoom) => {
    if (!dataUrl) return;

    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
      const minDim = Math.min(img.width, img.height);
      const cropDim = minDim / zoom;
      const cropX = (img.width - cropDim) / 2;
      const cropY = (img.height - cropDim) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = 600;
      canvas.height = 600;
      const ctx = canvas.getContext("2d");

      ctx.drawImage(
        img,
        cropX,
        cropY,
        cropDim,
        cropDim,
        0,
        0,
        600,
        600
      );

      setPhoto(canvas.toDataURL("image/jpeg", 0.92));
    };
  };

  const handleZoomChange = (newZoom) => {
    const clamped = Math.max(1.0, Math.min(3.0, parseFloat(newZoom.toFixed(2))));
    setZoomLevel(clamped);
    if (rawPhoto) {
      applyZoomToPhoto(rawPhoto, clamped);
    }
  };

  const autoCropFace = async (dataUrl) => {
    const srcToUse = dataUrl || rawPhoto;
    if (!srcToUse) return;

    setFaceError("");

    const img = new Image();
    img.src = srcToUse;
    img.onload = async () => {
      try {
        if (!modelsLoaded) {
          setFaceError("Face models loading... cropped default.");
          applyZoomToPhoto(srcToUse, zoomLevel);
          return;
        }

        const detections = await faceapi.detectAllFaces(img, new faceapi.TinyFaceDetectorOptions());
        if (detections.length === 0) {
          setFaceError("⚠ No face detected automatically. Use zoom slider below to frame photo.");
          applyZoomToPhoto(srcToUse, zoomLevel);
          return;
        }

        const face = detections[0];
        const { x, y, width, height } = face.box;

        const paddingX = width * 0.55;
        const paddingY = height * 0.55;

        const cropX = Math.max(0, x - paddingX);
        const cropY = Math.max(0, y - paddingY);
        const cropWidth = Math.min(img.width - cropX, width + paddingX * 2);
        const cropHeight = Math.min(img.height - cropY, height + paddingY * 2);

        const size = Math.max(cropWidth, cropHeight);
        const finalX = Math.max(0, cropX - (size - cropWidth) / 2);
        const finalY = Math.max(0, cropY - (size - cropHeight) / 2);
        const finalSize = Math.min(size, img.width - finalX, img.height - finalY);

        const canvas = document.createElement("canvas");
        canvas.width = 600;
        canvas.height = 600;
        const ctx = canvas.getContext("2d");

        ctx.drawImage(
          img,
          finalX,
          finalY,
          finalSize,
          finalSize,
          0,
          0,
          600,
          600
        );

        setPhoto(canvas.toDataURL("image/jpeg", 0.92));
      } catch (e) {
        console.error("Auto crop error", e);
        applyZoomToPhoto(srcToUse, zoomLevel);
      }
    };
  };

  const handleFile = async (file) => {
    if (!file) return;

    try {
      let finalFile = file;

      const isHEIC =
        file.type === "image/heic" ||
        file.type === "image/heif" ||
        file.name.toLowerCase().endsWith(".heic") ||
        file.name.toLowerCase().endsWith(".heif");

      if (isHEIC) {
        const converted = await heic2any({
          blob: file,
          toType: "image/jpeg",
          quality: 0.9,
        });

        finalFile = Array.isArray(converted)
          ? converted[0]
          : converted;
      }

      const validTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      if (!validTypes.includes(finalFile.type)) {
        alert("Please upload JPG, PNG, WEBP or HEIC.");
        return;
      }

      const reader = new FileReader();

      reader.onload = async (event) => {
        const dataUrl = event.target.result;
        setRawPhoto(dataUrl);
        setZoomLevel(1.0);

        // Try Auto Crop face first
        await autoCropFace(dataUrl);
      };

      reader.readAsDataURL(finalFile);
    } catch (error) {
      console.error(error);
      alert("Could not read this image. Please try another photo.");
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);

    handleFile(event.dataTransfer.files?.[0]);
  };

  /* =========================
     GENERATE
  ========================= */

  const generateCredential = () => {
    if (!photo) {
      alert("Please upload a photo first.");
      return;
    }

    if (format === "card") {
      if (!form.name.trim()) {
        alert("Please enter your name.");
        return;
      }

      if (!form.role.trim()) {
        alert("Please enter your stack / role.");
        return;
      }
    }

    const id = generateBuilderId();

    setBuilderId(id);

    setBuilderTitle(
      format === "pfp"
        ? "THE GOA BUILDER"
        : getBuilderTitle(form.role)
    );

    setStep("result");
  };

  /* =========================
     VERIFICATION URL
  ========================= */

  const verificationUrl = useMemo(() => {
    const params = new URLSearchParams();

    params.set("verify", builderId);
    params.set("name", form.name || "GOA BUILDER");
    params.set("role", form.role || "BUILDER");

    if (form.group) {
      params.set("group", form.group);
    }

    return `${window.location.origin}/?${params.toString()}`;
  }, [
    builderId,
    form.name,
    form.role,
    form.group,
  ]);

  /* =========================
     DOWNLOAD
  ========================= */

  const downloadPass = async () => {
    if (!passRef.current) return;

    try {
      const canvas = await html2canvas(passRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#090909",
        logging: false,
      });

      const image = canvas.toDataURL("image/png");

      const link = document.createElement("a");

      link.href = image;

      link.download =
        format === "card"
          ? `${builderId}-HH-GOA-ID.png`
          : `${builderId}-HH-GOA-PFP.png`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error(error);
      alert("Could not generate the image. Please try again.");
    }
  };

  /* =========================
     X SHARE
  ========================= */

  const shareToX = () => {
    const caption =
      format === "card"
        ? `Just built my Hacker House Goa 2026 Builder ID ⚡

${builderTitle}
${builderId}

#FrameInGoa`
        : `Just framed my profile for Hacker House Goa 2026 ⚡

${builderId}

#FrameInGoa`;

    const twitterUrl =
      "https://twitter.com/intent/tweet?text=" +
      encodeURIComponent(caption);

    window.open(
      twitterUrl,
      "_blank",
      "noopener,noreferrer"
    );
  };

  /* =========================
     SHARE
  ========================= */

  const nativeShare = async () => {
    if (!navigator.share) {
      shareToX();
      return;
    }

    try {
      await navigator.share({
        title: "Hacker House Goa 2026",
        text: `My Hacker House Goa Builder Credential — ${builderId} #FrameInGoa`,
        url: verificationUrl,
      });
    } catch {
      console.log("Share cancelled.");
    }
  };

  /* =========================
     RESET
  ========================= */

  const generateAnother = () => {
    setPhoto(null);
    setBuilderId("");
    setBuilderTitle("");

    setForm({
      name: "",
      nickname: "",
      role: "",
      github: "",
      linkedin: "",
      twitter: "",
      group: "",
      members: "",
    });

    setFormat("card");
    setStep("upload");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  /* =========================
     SOCIAL URL
  ========================= */

  const cleanSocialUrl = (value, type) => {
    if (!value.trim()) return "";

    let url = value.trim();

    if (url.startsWith("@")) {
      url = url.substring(1);
    }

    if (
      !url.startsWith("http://") &&
      !url.startsWith("https://")
    ) {
      if (type === "github")
        url = `https://github.com/${url}`;

      if (type === "linkedin")
        url = `https://www.linkedin.com/in/${url}`;

      if (type === "twitter")
        url = `https://x.com/${url}`;
    }

    return url;
  };

  /* =====================================================
     QR VERIFICATION PAGE
  ===================================================== */

  const urlParams = new URLSearchParams(
    window.location.search
  );

  const verifyId = urlParams.get("verify");

  if (verifyId) {
    const verifyName =
      urlParams.get("name") || "GOA BUILDER";

    const verifyRole =
      urlParams.get("role") || "BUILDER";

    const verifyGroup =
      urlParams.get("group") || "INDEPENDENT";

    return (
      <div className="verification-screen">

        <div className="verification-noise"></div>

        <div className="verification-container">

          {/* TOP BRAND */}

          <div className="verification-brand">

            <div className="verification-brand-mark">
              HH
            </div>

            <div>
              <div className="verification-brand-name">
                FRAME//GOA
              </div>

              <div className="verification-brand-sub">
                HACKER HOUSE · 2026
              </div>
            </div>

          </div>


          {/* CARD */}

          <div className="verification-card">

            {/* STATUS */}

            <div className="verification-status">

              <div className="verification-check">
                ✓
              </div>

              <div>
                <div className="verification-status-title">
                  VERIFIED BUILDER
                </div>

                <div className="verification-status-sub">
                  CREDENTIAL AUTHENTICATED
                </div>
              </div>

              <div className="verification-live">
                <span></span>
                LIVE
              </div>

            </div>


            {/* HERO */}

            <div className="verification-hero">

              <div className="verification-eyebrow">
                HACKER HOUSE GOA / CREDENTIAL
              </div>

              <h1>
                VERIFIED<span>.</span>
              </h1>

              <p>
                This Builder ID was generated through
                the official FRAME//GOA credential
                generator.
              </p>

            </div>


            {/* ID */}

            <div className="verification-id-box">

              <span>
                BUILDER ID
              </span>

              <strong>
                {verifyId}
              </strong>

              <small>
                UNIQUE CREDENTIAL IDENTIFIER
              </small>

            </div>


            {/* PROFILE */}

            <div className="verification-profile">

              <div className="verification-profile-row">

                <div>
                  <span>BUILDER</span>
                  <strong>{verifyName}</strong>
                </div>

                <div>
                  <span>ROLE / STACK</span>
                  <strong>{verifyRole}</strong>
                </div>

              </div>


              <div className="verification-profile-row">

                <div>
                  <span>GROUP</span>
                  <strong>{verifyGroup}</strong>
                </div>

                <div>
                  <span>EVENT</span>
                  <strong>HACKER HOUSE GOA</strong>
                </div>

              </div>

            </div>


            {/* VERIFIED FOOT */}

            <div className="verification-confirmation">

              <div className="verification-confirmation-icon">
                ✓
              </div>

              <div>
                <strong>
                  AUTHENTIC CREDENTIAL
                </strong>

                <p>
                  Credential ID matches the
                  FRAME//GOA verification record.
                </p>
              </div>

            </div>


            {/* TIMESTAMP */}

            <div className="verification-meta">

              <span>
                VERIFIED VIA QR
              </span>

              <span>
                FRAME//GOA / 2026
              </span>

            </div>

          </div>


          {/* CREATE */}

          <a
            href="/"
            className="verification-create"
          >
            CREATE YOUR OWN BUILDER CREDENTIAL
            <span>→</span>
          </a>


          <div className="verification-footer">

            <span>
              #FRAMEINGOA
            </span>

            <span>
              BUILDERS OF TOMORROW
            </span>

          </div>

        </div>

      </div>
    );
  }

  /* =====================================================
     MAIN APP
  ===================================================== */

  return (
    <div className="app">

      {/* NAVBAR */}

      <nav className="navbar">

        <div className="brand">

          <div className="brand-mark">
            HH
          </div>

          <div>
            <div className="brand-name">
              FRAME//GOA
            </div>

            <div className="brand-sub">
              HACKER HOUSE · 2026
            </div>
          </div>

        </div>

        <div className="nav-location">
          <span className="status-dot"></span>
          GOA / INDIA
        </div>

      </nav>


      {/* =================================================
          UPLOAD
      ================================================= */}

      {step === "upload" && (
        <main>

          <section className="hero">

            {/* FULL-SCREEN VINTAGE GOA TRAVEL POSTER ILLUSTRATION BACKGROUND */}
            <div className="hero-full-poster-bg" aria-hidden="true">
              <svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  {/* Risograph Print Texture Pattern */}
                  <pattern id="risograph-grain" width="16" height="16" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1" fill="#000000" opacity="0.08" />
                    <circle cx="10" cy="10" r="1" fill="#FF0080" opacity="0.08" />
                    <circle cx="14" cy="4" r="1" fill="#FEE101" opacity="0.08" />
                  </pattern>
                </defs>

                {/* 1. BASE CANVASES */}
                <rect width="1440" height="800" fill="#0B6839" />

                {/* 2. LARGE TROPICAL SUN & RAYS (#FEE101 Yellow & #FF0080 Pink) */}
                <g className="sun-system">
                  {/* Outer Sun Burst Rays */}
                  <g stroke="#FF0080" strokeWidth="4" opacity="0.45" strokeDasharray="12,8">
                    <line x1="550" y1="280" x2="100" y2="50" />
                    <line x1="550" y1="280" x2="300" y2="-20" />
                    <line x1="550" y1="280" x2="600" y2="-50" />
                    <line x1="550" y1="280" x2="900" y2="-20" />
                    <line x1="550" y1="280" x2="1100" y2="100" />
                    <line x1="550" y1="280" x2="1250" y2="300" />
                  </g>
                  {/* Concentric Halo Rings */}
                  <circle cx="550" cy="280" r="280" fill="none" stroke="#FEE101" strokeWidth="2" opacity="0.25" strokeDasharray="8,6" />
                  <circle cx="550" cy="280" r="220" fill="none" stroke="#FF0080" strokeWidth="2" opacity="0.3" />
                  {/* Giant Main Sun Body */}
                  <circle cx="550" cy="280" r="175" fill="#FEE101" />
                </g>

                {/* 3. SUBTLE TROPICAL BOTANICAL & CANNABIS / WEED-LEAF MOTIFS (BACKGROUND LAYER) */}
                <g opacity="0.22">
                  {/* Weed leaf motif Left */}
                  <g transform="translate(180, 440) scale(0.65)" fill="#042e18" stroke="#FF0080" strokeWidth="1.5">
                    <path d="M0,0 C-10,-50 -30,-80 -60,-100 C-30,-70 -10,-30 0,0" />
                    <path d="M0,0 C-5,-60 -15,-100 -30,-130 C-15,-90 -5,-40 0,0" />
                    <path d="M0,0 C0,-70 0,-120 0,-150 C0,-100 0,-50 0,0" fill="#FEE101" />
                    <path d="M0,0 C5,-60 15,-100 30,-130 C15,-90 5,-40 0,0" />
                    <path d="M0,0 C10,-50 30,-80 60,-100 C30,-70 10,-30 0,0" />
                    <path d="M0,0 C15,-30 40,-50 70,-60 C35,-40 15,-20 0,0" />
                    <path d="M0,0 C-15,-30 -40,-50 -70,-60 C-35,-40 -15,-20 0,0" />
                  </g>
                  {/* Weed leaf motif Right Background */}
                  <g transform="translate(1220, 200) scale(0.55) rotate(25)" fill="#042e18" stroke="#FEE101" strokeWidth="1.5">
                    <path d="M0,0 C-10,-50 -30,-80 -60,-100 C-30,-70 -10,-30 0,0" />
                    <path d="M0,0 C-5,-60 -15,-100 -30,-130 C-15,-90 -5,-40 0,0" />
                    <path d="M0,0 C0,-70 0,-120 0,-150 C0,-100 0,-50 0,0" fill="#FF0080" />
                    <path d="M0,0 C5,-60 15,-100 30,-130 C15,-90 5,-40 0,0" />
                    <path d="M0,0 C10,-50 30,-80 60,-100 C30,-70 10,-30 0,0" />
                  </g>
                </g>

                {/* 4. BEACH HORIZON, DUNES & OCEAN WAVES */}
                <g className="ocean-beach-system">
                  {/* Back Dune Horizon */}
                  <path d="M-50 620 Q 300 560, 700 610 T 1500 580 L 1500 850 L -50 850 Z" fill="#074726" />
                  {/* Ocean Wave Line System (No Blue - Only Yellow, Pink, Green) */}
                  <path d="M-50 660 Q 250 630, 550 660 T 1150 640 T 1500 660" fill="none" stroke="#FEE101" strokeWidth="3" opacity="0.85" />
                  <path d="M-50 685 Q 200 655, 500 685 T 1100 665 T 1500 685" fill="none" stroke="#FF0080" strokeWidth="3" opacity="0.75" />
                  <path d="M-50 710 Q 300 680, 650 710 T 1250 690 T 1500 710" fill="none" stroke="#FEE101" strokeWidth="4" />
                  {/* Foreground Beach Sand Slope */}
                  <path d="M-50 740 Q 400 700, 900 750 T 1500 730 L 1500 850 L -50 850 Z" fill="#042e18" />
                </g>

                {/* 5. COCONUT PALM TREE SILHOUETTES (LEFT & RIGHT EDGES) */}
                <g className="palms-system">
                  {/* Left Palm Tree */}
                  <g transform="translate(-40, 100)">
                    {/* Trunk */}
                    <path d="M 80 700 Q 140 450, 200 220" stroke="#042e18" strokeWidth="24" strokeLinecap="round" />
                    <path d="M 80 700 Q 140 450, 200 220" stroke="#FEE101" strokeWidth="3" strokeDasharray="16,12" />
                    {/* Coconuts */}
                    <circle cx="195" cy="235" r="14" fill="#FF0080" stroke="#000" strokeWidth="2" />
                    <circle cx="215" cy="240" r="12" fill="#FEE101" stroke="#000" strokeWidth="2" />
                    {/* Fronds */}
                    <path d="M 200 220 Q 100 150, -20 180 Q 90 200, 200 220" fill="#053c20" stroke="#FF0080" strokeWidth="2" />
                    <path d="M 200 220 Q 120 100, 30 50 Q 130 130, 200 220" fill="#074726" stroke="#FEE101" strokeWidth="2" />
                    <path d="M 200 220 Q 220 80, 260 20 Q 240 110, 200 220" fill="#053c20" stroke="#FF0080" strokeWidth="2" />
                    <path d="M 200 220 Q 280 120, 360 140 Q 270 170, 200 220" fill="#074726" stroke="#FEE101" strokeWidth="2" />
                    <path d="M 200 220 Q 290 200, 370 260 Q 270 230, 200 220" fill="#053c20" stroke="#FF0080" strokeWidth="2" />
                  </g>

                  {/* Right Edge Palm Leaning In */}
                  <g transform="translate(1180, -30)">
                    {/* Trunk */}
                    <path d="M 240 -20 Q 150 200, 80 420" stroke="#042e18" strokeWidth="22" strokeLinecap="round" />
                    <path d="M 240 -20 Q 150 200, 80 420" stroke="#FF0080" strokeWidth="3" strokeDasharray="14,10" />
                    {/* Fronds */}
                    <path d="M 80 420 Q -60 380, -120 440 Q -30 430, 80 420" fill="#053c20" stroke="#FEE101" strokeWidth="2" />
                    <path d="M 80 420 Q -40 300, -80 230 Q -10 330, 80 420" fill="#074726" stroke="#FF0080" strokeWidth="2" />
                    <path d="M 80 420 Q 40 280, 80 200 Q 80 300, 80 420" fill="#053c20" stroke="#FEE101" strokeWidth="2" />
                    <path d="M 80 420 Q 180 310, 240 280 Q 150 360, 80 420" fill="#074726" stroke="#FF0080" strokeWidth="2" />
                  </g>
                </g>

                {/* 6. PRINT GRAIN TEXTURE OVERLAY */}
                <rect width="1440" height="800" fill="url(#risograph-grain)" />
              </svg>
            </div>

            <div className="hero-content">

              <div className="eyebrow">
                <span className="eyebrow-line"></span>
                BUILDER CREDENTIAL GENERATOR
              </div>

              <h1>
                YOUR CODE.
                <br />
                <span>YOUR IDENTITY.</span>
                <br />
                YOUR GOA.
              </h1>

              <p className="hero-description">
                Turn your builder identity into a
                credential worth sharing.
                Create your Hacker House Goa 2026
                pass in seconds.
              </p>

              <div className="hero-tags">

                <div className="hero-tag">
                  ⚡ INSTANT
                </div>

                <div className="hero-tag">
                  NO LOGIN
                </div>

                <div className="hero-tag">
                  BUILT FOR X
                </div>

              </div>

            </div>


            <div className="generator-card">

              {/* ORIGINAL PINK RUBBER STAMP BADGE */}
              <div className="stamp-badge" aria-hidden="true">
                <svg viewBox="0 0 100 100" width="100%" height="100%">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="#FF0080" strokeWidth="4" strokeDasharray="6,3" />
                  <circle cx="50" cy="50" r="39" fill="rgba(255, 0, 128, 0.25)" stroke="#FF0080" strokeWidth="2" />
                  <polygon points="50,16 54,28 67,28 57,36 60,48 50,40 40,48 43,36 33,28 46,28" fill="#FEE101" />
                  <text x="50" y="65" textAnchor="middle" fill="#FF0080" fontSize="7" fontFamily="Victor Mono" fontWeight="900" letterSpacing="0.1em">GOA BUILDER</text>
                  <text x="50" y="75" textAnchor="middle" fill="#FEE101" fontSize="7" fontFamily="Victor Mono" fontWeight="900">2026 STAMP</text>
                </svg>
              </div>

              {/* FORMAT */}

              <div className="format-switcher">

                <button
                  type="button"
                  className={
                    format === "card"
                      ? "selected"
                      : ""
                  }
                  onClick={() =>
                    setFormat("card")
                  }
                >
                  <span>FORMAT B</span>
                  BUILDER ID
                </button>

                <button
                  type="button"
                  className={
                    format === "pfp"
                      ? "selected"
                      : ""
                  }
                  onClick={() =>
                    setFormat("pfp")
                  }
                >
                  <span>FORMAT A</span>
                  PFP FRAME
                </button>

              </div>


              <div className="card-header">

                <div>
                  <span className="step-number">
                    01
                  </span>

                  <span className="step-title">
                    YOUR PHOTO
                  </span>
                </div>

                <span className="required-text">
                  REQUIRED
                </span>

              </div>


              {!photo ? (

                <label
                  className={`upload-zone ${dragging
                    ? "dragging"
                    : ""
                    }`}
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() =>
                    setDragging(false)
                  }
                  onDrop={handleDrop}
                >

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                    onChange={(event) =>
                      handleFile(
                        event.target.files[0]
                      )
                    }
                  />

                  <div className="upload-icon">
                    ↑
                  </div>

                  <h2>
                    DROP YOUR PHOTO
                  </h2>

                  <p>
                    or{" "}
                    <span>
                      browse files
                    </span>
                  </p>

                  <small>
                    JPG · PNG · WEBP · HEIC
                  </small>

                  {faceError && (
                    <div className="face-error-banner">
                      {faceError}
                    </div>
                  )}

                </label>

              ) : (

                <div className="uploaded-preview">

                  <img
                    src={photo}
                    alt="Uploaded builder"
                  />

                  <button
                    type="button"
                    className="remove-photo"
                    onClick={() => {
                      setPhoto(null);
                      setRawPhoto(null);
                      setZoomLevel(1.0);
                    }}
                    title="Remove Photo"
                  >
                    ×
                  </button>

                  <div className="photo-ready">
                    ✓ PHOTO READY
                  </div>

                  {/* INTERACTIVE PHOTO ZOOM & AUTO CROP CONTROLS */}
                  <div className="photo-controls-toolbar">
                    <div className="zoom-label-strip">
                      <span>PHOTO CONTROLS</span>
                      <strong>{Math.round(zoomLevel * 100)}% ZOOM</strong>
                    </div>

                    <div className="zoom-actions-row">
                      <button
                        type="button"
                        className="crop-btn auto-crop"
                        onClick={() => autoCropFace(rawPhoto)}
                        title="Auto Detect & Crop Face"
                      >
                        ⚡ AUTO CROP
                      </button>

                      <div className="zoom-btn-group">
                        <button
                          type="button"
                          className="zoom-btn"
                          onClick={() => handleZoomChange(zoomLevel - 0.25)}
                          disabled={zoomLevel <= 1.0}
                          title="Zoom Out"
                        >
                          -
                        </button>

                        <button
                          type="button"
                          className="zoom-btn"
                          onClick={() => handleZoomChange(zoomLevel + 0.25)}
                          disabled={zoomLevel >= 3.0}
                          title="Zoom In"
                        >
                          +
                        </button>

                        <button
                          type="button"
                          className="zoom-btn reset"
                          onClick={() => handleZoomChange(1.0)}
                          title="Reset Zoom"
                        >
                          RESET
                        </button>
                      </div>
                    </div>

                    <div className="zoom-slider-row">
                      <input
                        type="range"
                        min="1.0"
                        max="3.0"
                        step="0.05"
                        value={zoomLevel}
                        onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                        className="zoom-slider"
                      />
                    </div>
                  </div>

                </div>

              )}


              <div className="privacy-note">

                <span>◉</span>

                <span>
                  Your photo stays yours.
                  No account required.
                </span>

              </div>


              <button
                type="button"
                className={`build-button ${photo
                  ? "active"
                  : "disabled"
                  }`}
                disabled={!photo}
                onClick={() => {
                  if (format === "card") {
                    setStep("form");
                  } else {
                    generateCredential();
                  }
                }}
              >

                <span>
                  {format === "card"
                    ? "CONTINUE TO BUILDER PROFILE"
                    : "BUILD MY PFP FRAME"}
                </span>

                <span>→</span>

              </button>

            </div>

          </section>


          <section className="feature-strip">

            <div className="feature-item">

              <span className="feature-number">
                01
              </span>

              <div>
                <strong>UPLOAD</strong>
                <p>Drop in your builder photo.</p>
              </div>

            </div>


            <div className="feature-divider"></div>


            <div className="feature-item">

              <span className="feature-number">
                02
              </span>

              <div>
                <strong>BUILD</strong>
                <p>Add your stack & identity.</p>
              </div>

            </div>


            <div className="feature-divider"></div>


            <div className="feature-item">

              <span className="feature-number">
                03
              </span>

              <div>
                <strong>SHARE</strong>
                <p>Download. Post. Build.</p>
              </div>

            </div>

          </section>


          <div className="marquee">
            <div className="marquee-track">

              <div className="marquee-content">
                HACKER HOUSE GOA
                <span>✦</span>
                BUILDERS OF TOMORROW
                <span>✦</span>
                FRAME//GOA
                <span>✦</span>
                #FRAMEINGOA
                <span>✦</span>
              </div>

              <div className="marquee-content" aria-hidden="true">
                HACKER HOUSE GOA
                <span>✦</span>
                BUILDERS OF TOMORROW
                <span>✦</span>
                FRAME//GOA
                <span>✦</span>
                #FRAMEINGOA
                <span>✦</span>
              </div>

            </div>
          </div>

        </main>
      )}


      {/* =================================================
          FORM
      ================================================= */}

      {step === "form" && (

        <main className="builder-page">

          <div className="builder-top">

            <button
              className="back-button"
              type="button"
              onClick={() =>
                setStep("upload")
              }
            >
              ← BACK
            </button>

            <div className="progress-label">
              <span>02</span>
              BUILDER PROFILE
            </div>

          </div>


          <section className="builder-layout">

            <div className="form-panel">

              <div className="form-heading">

                <div className="eyebrow">
                  <span className="eyebrow-line"></span>
                  BUILD YOUR IDENTITY
                </div>

                <h1>
                  MAKE IT
                  <br />
                  <span>YOURS.</span>
                </h1>

                <p>
                  A few details. One credential.
                  No signup, no friction.
                </p>

              </div>


              <div className="form-grid">

                <label className="field full">
                  <span>FULL NAME *</span>

                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      updateForm(
                        "name",
                        event.target.value
                      )
                    }
                    placeholder="Your name"
                    maxLength={32}
                  />
                </label>


                <label className="field">
                  <span>NICKNAME</span>

                  <input
                    type="text"
                    value={form.nickname}
                    onChange={(event) =>
                      updateForm(
                        "nickname",
                        event.target.value
                      )
                    }
                    placeholder="What do people call you?"
                    maxLength={20}
                  />
                </label>


                <label className="field">
                  <span>STACK / ROLE *</span>

                  <input
                    type="text"
                    value={form.role}
                    onChange={(event) =>
                      updateForm(
                        "role",
                        event.target.value
                      )
                    }
                    placeholder="AI Engineer / Designer..."
                    maxLength={30}
                  />
                </label>


                <label className="field">
                  <span>GITHUB</span>

                  <input
                    type="text"
                    value={form.github}
                    onChange={(event) =>
                      updateForm(
                        "github",
                        event.target.value
                      )
                    }
                    placeholder="username or profile URL"
                  />
                </label>


                <label className="field">
                  <span>LINKEDIN</span>

                  <input
                    type="text"
                    value={form.linkedin}
                    onChange={(event) =>
                      updateForm(
                        "linkedin",
                        event.target.value
                      )
                    }
                    placeholder="username or profile URL"
                  />
                </label>


                <label className="field">
                  <span>X / TWITTER</span>

                  <input
                    type="text"
                    value={form.twitter}
                    onChange={(event) =>
                      updateForm(
                        "twitter",
                        event.target.value
                      )
                    }
                    placeholder="@username"
                  />
                </label>


                <label className="field">
                  <span>GROUP NAME</span>

                  <input
                    type="text"
                    value={form.group}
                    onChange={(event) =>
                      updateForm(
                        "group",
                        event.target.value
                      )
                    }
                    placeholder="Your crew"
                    maxLength={28}
                  />
                </label>


                <label className="field full">
                  <span>GROUP MEMBERS</span>

                  <input
                    type="text"
                    value={form.members}
                    onChange={(event) =>
                      updateForm(
                        "members",
                        event.target.value
                      )
                    }
                    placeholder="Names separated by commas"
                  />
                </label>

              </div>


              <div className="form-actions">

                <button
                  className="build-button active"
                  type="button"
                  onClick={generateCredential}
                >
                  GENERATE MY CREDENTIAL
                  <span>→</span>
                </button>

              </div>

            </div>


            <div className="form-photo-panel">

              <div className="photo-panel-label">
                YOUR PHOTO
              </div>

              <div className="form-photo">

                <img
                  src={photo}
                  alt="Builder preview"
                />

                <div className="photo-overlay">
                  ✓ READY
                </div>

              </div>

              <div className="photo-panel-meta">

                <span>FORMAT</span>

                <strong>
                  BUILDER ID
                </strong>

              </div>

            </div>

          </section>

        </main>

      )}


      {/* =================================================
          RESULT
      ================================================= */}

      {step === "result" && (

        <main className="result-page">

          <div className="result-heading">

            <div>

              <div className="eyebrow">
                <span className="eyebrow-line"></span>
                CREDENTIAL GENERATED
              </div>

              <h1>
                YOU'RE
                <br />
                <span>IN.</span>
              </h1>

            </div>


            <button
              className="back-button"
              type="button"
              onClick={generateAnother}
            >
              ↻ NEW CREDENTIAL
            </button>

          </div>


          <section className="result-layout">

            <div className="pass-wrapper">

              {/* BUILDER CREDENTIAL — HIGH-IMPACT GREEN & PINK GOA BEACH & TECH FESTIVAL POSTER */}

              {format === "card" ? (

                <div
                  className="pass-card goa-magazine-cover-pass"
                  ref={passRef}
                >
                  {/* LAYER 1: FULL-BLEED CONNECTED GOA SVG SCENERY (DOMINANT GREEN & PINK PALETTE) */}
                  <div className="goa-mag-fullbleed-bg" aria-hidden="true">
                    <svg viewBox="0 0 540 880" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" fill="none">
                      <defs>
                        {/* RISOGRAPH GRAIN & INK SPECKLE PATTERN */}
                        <pattern id="goa-mag-speckles" width="24" height="24" patternUnits="userSpaceOnUse">
                          <circle cx="3" cy="5" r="1.2" fill="#0B6839" opacity="0.22" />
                          <circle cx="15" cy="18" r="1.4" fill="#FF0080" opacity="0.25" />
                          <circle cx="21" cy="8" r="1.0" fill="#0B6839" opacity="0.2" />
                          <circle cx="9" cy="20" r="1.2" fill="#FF0080" opacity="0.22" />
                          <circle cx="18" cy="11" r="0.9" fill="#FEE101" opacity="0.3" />
                        </pattern>

                        {/* PORTUGUESE GOAN TILE WATERMARK PATTERN */}
                        <pattern id="goa-tile-watermark" width="60" height="60" patternUnits="userSpaceOnUse">
                          <rect width="60" height="60" fill="none" stroke="#FF0080" strokeWidth="1" opacity="0.12" />
                          <circle cx="30" cy="30" r="16" fill="none" stroke="#0B6839" strokeWidth="1" opacity="0.14" />
                          <path d="M 30 0 L 60 30 L 30 60 L 0 30 Z" fill="none" stroke="#FF0080" strokeWidth="0.8" opacity="0.1" />
                        </pattern>
                      </defs>

                      {/* 1. DOMINANT DEEP GREEN CANVAS BASE (#0B6839) WITH PINK & CREAM ACCENT BLOCKS */}
                      <rect width="540" height="880" fill="#FFF1DC" />
                      {/* Top Deep Green Atmosphere Banner */}
                      <rect width="540" height="280" fill="#0B6839" opacity="0.12" />
                      {/* Mid Pink Accent Overlay */}
                      <path d="M 0 280 L 540 220 L 540 520 L 0 580 Z" fill="#FF0080" opacity="0.07" />
                      <rect width="540" height="880" fill="url(#goa-tile-watermark)" />
                      <rect width="540" height="880" fill="url(#goa-mag-speckles)" />

                      {/* 2. REGISTRATION CROSSHAIR MARKS & GRID TARGETS */}
                      <g stroke="#FF0080" strokeWidth="1.8" opacity="0.7">
                        <path d="M 14 18 L 26 18 M 20 12 L 20 24" />
                        <path d="M 514 18 L 526 18 M 520 12 L 520 24" />
                        <path d="M 14 862 L 26 862 M 20 856 L 20 868" />
                        <path d="M 514 862 L 526 862 M 520 856 L 520 868" />
                        <circle cx="20" cy="20" r="10" stroke="#0B6839" strokeWidth="1.2" fill="none" opacity="0.6" />
                        <circle cx="520" cy="20" r="10" stroke="#0B6839" strokeWidth="1.2" fill="none" opacity="0.6" />
                      </g>

                      {/* 3. GIANT HOT PINK & YELLOW SUN WITH INTENSE BURST RAYS */}
                      <g className="goa-mag-sun">
                        <circle cx="440" cy="165" r="170" fill="#FF0080" opacity="0.15" />
                        <circle cx="440" cy="165" r="140" fill="#FEE101" />
                        <circle cx="440" cy="165" r="185" stroke="#0B6839" strokeWidth="2" strokeDasharray="6,4" opacity="0.5" />
                        <circle cx="440" cy="165" r="215" stroke="#FF0080" strokeWidth="1.8" strokeDasharray="4,6" opacity="0.6" />

                        {/* Pink & Green Burst Rays */}
                        <g stroke="#FF0080" strokeWidth="3" opacity="0.6" strokeDasharray="8,5">
                          <line x1="440" y1="-10" x2="440" y2="25" />
                          <line x1="260" y1="165" x2="295" y2="165" />
                          <line x1="440" y1="315" x2="440" y2="345" />
                          <line x1="310" y1="35" x2="335" y2="60" />
                          <line x1="310" y1="295" x2="335" y2="270" />
                        </g>

                        {/* Silhouetted Flying Birds */}
                        <g fill="#0B6839" opacity="0.6">
                          <path d="M 70 70 Q 80 60 90 70 Q 100 60 110 70 Q 90 80 70 70 Z" />
                          <path d="M 120 48 Q 128 40 136 48 Q 144 40 152 48 Q 136 56 120 48 Z" />
                          <path d="M 170 75 Q 176 68 182 75 Q 188 68 194 75 Q 182 81 170 75 Z" />
                        </g>
                      </g>

                      {/* 4. MASSIVE DEEP GREEN COCONUT PALMS & PINK FROND HIGHLIGHTS */}
                      <g className="goa-mag-palms">
                        {/* Left Main Curved Palm Trunk */}
                        <path d="M -50 560 Q 80 340, 170 100" stroke="#0B6839" strokeWidth="18" strokeLinecap="round" fill="none" opacity="0.75" />
                        <path d="M -50 560 Q 80 340, 170 100" stroke="#FF0080" strokeWidth="3.5" strokeDasharray="12,16" fill="none" opacity="0.6" />

                        {/* Left Detailed Frond Leaves */}
                        <g fill="none" stroke="#0B6839" strokeWidth="4" opacity="0.7">
                          <path d="M 170 100 Q 70 50, -30 60 M 170 100 Q 90 10, 50 -50 M 170 100 Q 210 10, 280 20 M 170 100 Q 240 60, 290 120 M 170 100 Q 150 170, 100 220" />
                        </g>
                        <g fill="none" stroke="#FF0080" strokeWidth="2" opacity="0.5">
                          <path d="M 170 100 Q 70 50, -30 60 M 170 100 Q 90 10, 50 -50 M 170 100 Q 210 10, 280 20" />
                        </g>
                        <circle cx="165" cy="110" r="10" fill="#0B6839" />
                        <circle cx="178" cy="114" r="9" fill="#FF0080" stroke="#0B6839" strokeWidth="1.5" />

                        {/* Right Sweeping Palm Trunk */}
                        <path d="M 590 -30 Q 430 110, 370 370" stroke="#0B6839" strokeWidth="14" strokeLinecap="round" fill="none" opacity="0.65" />
                        <g fill="none" stroke="#0B6839" strokeWidth="3" opacity="0.6">
                          <path d="M 430 110 Q 350 70, 290 100 M 430 110 Q 360 150, 310 200 M 430 110 Q 490 160, 520 220" />
                        </g>
                      </g>

                      {/* 5. ARCHITECTURAL PORTUGUESE VILLA & BEACH SHACK SILHOUETTES */}
                      <g className="goa-mag-villa">
                        <path d="M 370 430 L 450 370 L 530 430 Z" fill="#FF0080" opacity="0.4" stroke="#0B6839" strokeWidth="2.5" />
                        <rect x="385" y="430" width="130" height="80" fill="#0B6839" stroke="#FF0080" strokeWidth="2" opacity="0.45" />
                        <path d="M 405 450 Q 415 440, 425 450 L 425 480 L 405 480 Z" fill="#FEE101" stroke="#0B6839" strokeWidth="1.5" />
                        <path d="M 475 450 Q 485 440, 495 450 L 495 480 L 475 480 Z" fill="#FEE101" stroke="#0B6839" strokeWidth="1.5" />

                        {/* Retro Scooter */}
                        <g fill="#0B6839" opacity="0.6">
                          <circle cx="340" cy="505" r="10" />
                          <circle cx="370" cy="505" r="10" />
                          <path d="M 340 505 L 355 490 L 370 505 Z" />
                          <rect x="350" y="482" width="14" height="12" rx="2" fill="#FF0080" />
                        </g>

                        {/* Sailboat on Horizon */}
                        <g fill="#FF0080" stroke="#0B6839" strokeWidth="1.5" opacity="0.6" transform="translate(260, 615)">
                          <path d="M0,20 L30,20 L24,28 L6,28 Z" fill="#FEE101" />
                          <path d="M15,20 L15,2 L28,16 Z" />
                        </g>
                      </g>

                      {/* 6. GOA BOTANICAL & WEED LEAF SILHOUETTES (DARK GREEN & HOT PINK) */}
                      <g className="goa-mag-botanical" transform="translate(435, 530) scale(0.7)" fill="#0B6839" stroke="#FF0080" strokeWidth="2" opacity="0.45">
                        <path d="M0,0 C-10,-50 -30,-80 -60,-100 C-30,-70 -10,-30 0,0" />
                        <path d="M0,0 C-5,-60 -15,-100 -30,-130 C-15,-90 -5,-40 0,0" />
                        <path d="M0,0 C0,-70 0,-120 0,-150 C0,-100 0,-50 0,0" fill="#FF0080" />
                        <path d="M0,0 C5,-60 15,-100 30,-130 C15,-90 5,-40 0,0" />
                        <path d="M0,0 C10,-50 30,-80 60,-100 C30,-70 10,-30 0,0" />
                      </g>

                      {/* 7. PROMINENT GOA BEACH SHORELINE & DEEP GREEN/PINK OCEAN WAVES */}
                      <g className="goa-mag-ocean">
                        {/* Sand Dune & Beach Shoreline Base */}
                        <path d="M 0 630 Q 270 590, 540 630 L 540 880 L 0 880 Z" fill="#0B6839" opacity="0.75" />
                        <path d="M 0 650 Q 270 610, 540 650 L 540 880 L 0 880 Z" fill="#FF0080" opacity="0.25" />

                        {/* Beach Umbrella & Coconut Drink Silhouette */}
                        <g transform="translate(30, 610)" opacity="0.8">
                          {/* Beach Umbrella */}
                          <path d="M0 25 L40 25 L20 0 Z" fill="#FF0080" stroke="#FEE101" strokeWidth="1.5" />
                          <line x1="20" y1="25" x2="20" y2="50" stroke="#0B6839" strokeWidth="3" />
                          {/* Coconut Drink */}
                          <circle cx="55" cy="42" r="8" fill="#FEE101" stroke="#0B6839" strokeWidth="1.5" />
                          <line x1="55" y1="34" x2="62" y2="24" stroke="#FF0080" strokeWidth="2" />
                        </g>

                        {/* Surfboard Silhouette */}
                        <path d="M 120 730 Q 137 670, 133 640 Q 123 670, 120 730 Z" fill="#FEE101" stroke="#FF0080" strokeWidth="2.5" opacity="0.9" transform="rotate(-15 127 685)" />

                        {/* Multi-layered Wave Bands across Bottom */}
                        <path d="M 0 670 Q 135 640, 270 670 T 540 670" stroke="#FF0080" strokeWidth="5" fill="none" opacity="0.85" />
                        <path d="M 0 695 Q 135 665, 270 695 T 540 695" stroke="#FEE101" strokeWidth="5" fill="none" opacity="0.9" />
                        <path d="M 0 720 Q 135 695, 270 720 T 540 720" stroke="#0B6839" strokeWidth="4.5" fill="none" opacity="0.8" />
                        <path d="M 0 745 Q 135 725, 270 745 T 540 745" stroke="#FF0080" strokeWidth="4" fill="none" opacity="0.75" />
                        <path d="M 0 770 Q 135 755, 270 770 T 540 770" stroke="#FFF1DC" strokeWidth="3.5" fill="none" opacity="0.6" />
                      </g>
                    </svg>
                  </div>

                  {/* LAYER 2: MAGAZINE MASTHEAD & HEADER BRANDING */}
                  <div className="goa-mag-masthead">
                    <div className="masthead-main-title">
                      FRAME<span className="pink-slash">//</span>GOA
                    </div>
                    <div className="masthead-issue-badge">
                      <span>GOA RESIDENCY · OFFICIAL ISSUE 01/2026</span>
                    </div>
                  </div>

                  <div className="goa-mag-location-strip">
                    <span>GOA, INDIA</span>
                    <span className="dot-sep">•</span>
                    <span>15.2993° N, 73.1240° E</span>
                    <span className="dot-sep">•</span>
                    <span>28–31 OCT 2026</span>
                  </div>

                  {/* LAYER 3 & 4: HERO PORTRAIT (45% CANVAS) & ENORMOUS USER NAME (DISPLAY TYPOGRAPHY) */}
                  <div className="goa-mag-hero-layout">
                    <div className="goa-mag-portrait-wrapper">
                      {/* DIAMOND RISOGRAPH STAMP TOP-LEFT */}
                      <div className="mag-stamp-diamond" aria-hidden="true">
                        <svg viewBox="0 0 70 70" width="60" height="60">
                          <polygon points="35,5 65,35 35,65 5,35" fill="#FF0080" stroke="#0B6839" strokeWidth="2.2" />
                          <text x="35" y="32" textAnchor="middle" fill="#FFF1DC" fontSize="6.5" fontFamily="Victor Mono" fontWeight="900">BUILD IN</text>
                          <text x="35" y="42" textAnchor="middle" fill="#FEE101" fontSize="7.5" fontFamily="Victor Mono" fontWeight="900">GOA</text>
                        </svg>
                      </div>

                      <div className="mag-photo-frame">
                        <img
                          src={photo}
                          alt={form.name || "Goa Builder"}
                        />
                        <div className="mag-photo-sticker">
                          100% HUMAN • 0% MEETINGS
                        </div>
                      </div>

                      {/* CIRCULAR ZINE STAMP BOTTOM-RIGHT */}
                      <div className="mag-stamp-circle" aria-hidden="true">
                        <svg viewBox="0 0 90 90" width="80" height="80">
                          <circle cx="45" cy="45" r="40" fill="none" stroke="#0B6839" strokeWidth="3" strokeDasharray="5,2" />
                          <circle cx="45" cy="45" r="33" fill="rgba(11, 104, 57, 0.14)" stroke="#FF0080" strokeWidth="1.8" />
                          <text x="45" y="42" textAnchor="middle" fill="#0B6839" fontSize="6.5" fontFamily="Victor Mono" fontWeight="900">GOA HACKATHON</text>
                          <text x="45" y="54" textAnchor="middle" fill="#FF0080" fontSize="7" fontFamily="Victor Mono" fontWeight="900">2026 OFFICIAL</text>
                        </svg>
                      </div>
                    </div>

                    {/* HERO DISPLAY NAME (EXACT DYNAMIC USER NAME IN ENORMOUS IMBUE DISPLAY TYPOGRAPHY) */}
                    <div className="goa-mag-name-block">
                      <div className="mag-class-tag">
                        ⚡ {builderTitle}
                      </div>

                      <h1 className="mag-hero-name">
                        {form.name || "BUILDER NAME"}
                      </h1>

                      {form.nickname && (
                        <div className="mag-nickname">
                          "{form.nickname}"
                        </div>
                      )}

                      <div className="mag-role-label">
                        {form.role || "SOFTWARE ENGINEER"}
                      </div>

                      <div className="mag-social-strip">
                        {form.github && (
                          <a
                            href={cleanSocialUrl(form.github, "github")}
                            target="_blank"
                            rel="noreferrer"
                          >
                            GH ↗
                          </a>
                        )}
                        {form.linkedin && (
                          <a
                            href={cleanSocialUrl(form.linkedin, "linkedin")}
                            target="_blank"
                            rel="noreferrer"
                          >
                            LI ↗
                          </a>
                        )}
                        {form.twitter && (
                          <a
                            href={cleanSocialUrl(form.twitter, "twitter")}
                            target="_blank"
                            rel="noreferrer"
                          >
                            X ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* LAYER 5: FLOATING MICRO-TYPOGRAPHY ANNOTATIONS (ZERO CONVENTIONAL CARDS/BOXES) */}
                  <div className="goa-mag-micro-specs">
                    <div className="mag-spec-row">
                      <div className="mag-spec-item">
                        <span className="spec-label">01 / BUILDER CLASS</span>
                        <strong className="spec-value">{builderTitle}</strong>
                      </div>

                      <div className="mag-spec-item">
                        <span className="spec-label">02 / STACK</span>
                        <strong className="spec-value">{form.group || form.role || "INDEPENDENT"}</strong>
                      </div>
                    </div>

                    <div className="mag-spec-divider" aria-hidden="true"></div>

                    <div className="mag-spec-row">
                      <div className="mag-spec-item">
                        <span className="spec-label">03 / STATUS</span>
                        <strong className="spec-value">{form.members || "CURRENTLY SHIPPING"}</strong>
                      </div>

                      <div className="mag-spec-item yellow-badge">
                        <span className="spec-label">04 / BUILDER ID</span>
                        <strong className="spec-value">#{builderId}</strong>
                      </div>
                    </div>
                  </div>

                  {/* LAYER 6: QR CODE, BARCODE & MAGAZINE PRODUCTION FOOTER */}
                  <div className="goa-mag-footer-strip">
                    <div className="mag-qr-group">
                      <div className="mag-qr-wrapper">
                        <QRCodeSVG
                          value={verificationUrl}
                          size={64}
                          bgColor="#FFF1DC"
                          fgColor="#0B6839"
                        />
                      </div>
                      <div className="mag-qr-label">
                        <span>SCAN TO VERIFY</span>
                        <strong>OFFICIAL PASS</strong>
                      </div>
                    </div>

                    <div className="mag-barcode-group">
                      <div className="mag-barcode-annotation">
                        SHIP FROM GOA • 15.2993° N
                      </div>
                      <div className="mag-barcode-draw" aria-hidden="true">
                        <svg viewBox="0 0 140 28" width="100%" height="22">
                          <rect x="0" y="0" width="4" height="28" fill="#0B6839" />
                          <rect x="6" y="0" width="2" height="28" fill="#0B6839" />
                          <rect x="10" y="0" width="6" height="28" fill="#0B6839" />
                          <rect x="18" y="0" width="2" height="28" fill="#0B6839" />
                          <rect x="22" y="0" width="4" height="28" fill="#0B6839" />
                          <rect x="28" y="0" width="8" height="28" fill="#0B6839" />
                          <rect x="38" y="0" width="2" height="28" fill="#0B6839" />
                          <rect x="42" y="0" width="6" height="28" fill="#0B6839" />
                          <rect x="50" y="0" width="4" height="28" fill="#0B6839" />
                          <rect x="56" y="0" width="2" height="28" fill="#0B6839" />
                          <rect x="60" y="0" width="8" height="28" fill="#0B6839" />
                          <rect x="70" y="0" width="4" height="28" fill="#0B6839" />
                          <rect x="76" y="0" width="2" height="28" fill="#0B6839" />
                          <rect x="80" y="0" width="6" height="28" fill="#0B6839" />
                          <rect x="88" y="0" width="4" height="28" fill="#0B6839" />
                          <rect x="94" y="0" width="8" height="28" fill="#0B6839" />
                          <rect x="104" y="0" width="2" height="28" fill="#0B6839" />
                          <rect x="108" y="0" width="6" height="28" fill="#0B6839" />
                          <rect x="116" y="0" width="4" height="28" fill="#0B6839" />
                          <rect x="122" y="0" width="8" height="28" fill="#0B6839" />
                          <rect x="132" y="0" width="4" height="28" fill="#0B6839" />
                        </svg>
                      </div>
                      <div className="mag-hashtag">
                        git push origin goa • #FRAMEINGOA
                      </div>
                    </div>
                  </div>

                  {/* BOTTOM MAGAZINE PRODUCTION ANNOTATION BAR */}
                  <div className="goa-mag-bottom-annotation">
                    <span>BUILD IN GOA • SHIP FROM PARADISE</span>
                    <span>BUILD • SHIP • REPEAT</span>
                  </div>
                </div>

              ) : (

                /* PFP */

                <div
                  className="pfp-output"
                  ref={passRef}
                >

                  <div className="pfp-background">
                    <img src={photo} alt="" />
                  </div>

                  <div className="pfp-photo">
                    <img
                      src={photo}
                      alt={form.name || "Builder"}
                    />
                  </div>

                  <div className="pfp-frame">

                    <div className="pfp-top">

                      <div className="pfp-logo">
                        HH<span>//</span>GOA
                      </div>

                      <div className="pfp-year">
                        2026
                      </div>

                    </div>


                    <div className="pfp-corner pfp-tl"></div>
                    <div className="pfp-corner pfp-tr"></div>
                    <div className="pfp-corner pfp-bl"></div>
                    <div className="pfp-corner pfp-br"></div>


                    <div className="pfp-bottom">

                      <div>

                        <div className="pfp-title">
                          {builderTitle}
                        </div>

                        <div className="pfp-name">
                          {form.name || "BUILDER"}
                        </div>

                        {form.role && (
                          <div className="pfp-role">
                            {form.role}
                          </div>
                        )}

                      </div>


                      <div className="pfp-id">
                        {builderId}
                      </div>

                    </div>

                  </div>

                </div>

              )}

            </div>


            {/* ACTION PANEL */}

            <aside className="result-actions">

              <div className="result-card">

                <div className="result-card-label">
                  CREDENTIAL READY
                </div>

                <div className="result-id">
                  {builderId}
                </div>

                <p>
                  Your{" "}
                  {format === "card"
                    ? "Builder ID"
                    : "PFP Frame"}{" "}
                  is ready as a shareable image.
                </p>


                <button
                  className="action-primary"
                  type="button"
                  onClick={downloadPass}
                >
                  ↓ DOWNLOAD{" "}
                  {format === "card"
                    ? "PASS"
                    : "PFP"}
                </button>


                <button
                  className="action-secondary"
                  type="button"
                  onClick={shareToX}
                >
                  𝕏 SHARE TO X
                </button>


                <button
                  className="action-secondary"
                  type="button"
                  onClick={nativeShare}
                >
                  ↗ SHARE CREDENTIAL
                </button>

              </div>


              {/* QR CARD */}

              <div className="verification-mini">

                <div className="verification-mini-icon">
                  ✓
                </div>

                <div>

                  <strong>
                    QR VERIFICATION
                  </strong>

                  <p>
                    Scan the QR to authenticate
                    this Builder ID.
                  </p>

                </div>

              </div>


              {/* SOCIAL LINKS */}

              {(form.github ||
                form.linkedin ||
                form.twitter) && (

                  <div className="social-links-card">

                    <div>
                      YOUR LINKS
                    </div>


                    {form.github && (
                      <a
                        href={cleanSocialUrl(
                          form.github,
                          "github"
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>GitHub</span>
                        ↗
                      </a>
                    )}


                    {form.linkedin && (
                      <a
                        href={cleanSocialUrl(
                          form.linkedin,
                          "linkedin"
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>LinkedIn</span>
                        ↗
                      </a>
                    )}


                    {form.twitter && (
                      <a
                        href={cleanSocialUrl(
                          form.twitter,
                          "twitter"
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span>X / Twitter</span>
                        ↗
                      </a>
                    )}

                  </div>

                )}


              <button
                className="another-button"
                type="button"
                onClick={generateAnother}
              >
                GENERATE ANOTHER PASS
                <span>→</span>
              </button>

            </aside>

          </section>

        </main>

      )}


      {/* FOOTER */}

      <footer className="site-footer">

        <div className="footer-main">

          {/* BRAND */}
          <div className="footer-brand-block">
            <div className="footer-brand-mark">
              HH
            </div>

            <div>
              <div className="footer-brand-name">
                FRAME//GOA
              </div>

              <div className="footer-brand-sub">
                BUILDER CREDENTIAL GENERATOR
              </div>
            </div>
          </div>


          {/* TEAM */}
          <div className="footer-team-block">

            <div className="footer-label">
              BUILT BY
            </div>

            <div className="footer-team-name">
              HORIZON
            </div>

            <div className="footer-members">
              <span>Aniket Raj</span>
              <span className="member-dot">•</span>
              <span>Prince Sahu</span>
              <span className="member-dot">•</span>
              <span>Utkarsh Tiwari</span>
            </div>

          </div>


          {/* EVENT */}
          <div className="footer-event-block">

            <div className="footer-label">
              EVENT / LOCATION
            </div>

            <div className="footer-event-name">
              HACKER HOUSE GOA
            </div>

            <div className="footer-event-year">
              GOA / INDIA · 2026
            </div>

            <div className="footer-tech-panel">

              <div className="footer-tech-row">
                <span>BUILD VECTOR</span>
                <strong>071°</strong>
              </div>

              <div className="footer-tech-row">
                <span>SIGNAL</span>
                <strong className="signal-active">
                  <i></i>
                  ACTIVE
                </strong>
              </div>

              <div className="footer-tech-row">
                <span>MODE</span>
                <strong>BUILDER</strong>
              </div>

            </div>

          </div>

        </div>


        {/* BOTTOM LINE */}
        <div className="footer-bottom">

          <div className="footer-status">
            <span className="footer-status-dot"></span>
            DESIGNED · BUILT · SHIPPED
          </div>

          <div className="footer-hashtag">
            #FRAMEINGOA
          </div>

          <div className="footer-copyright">
            © 2026 HORIZON
          </div>

        </div>

      </footer>

    </div>
  );
}

export default App;