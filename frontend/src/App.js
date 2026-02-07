import { useState, useEffect, useCallback, useRef } from "react";
import "./App.css";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";

const LANGUAGES = {
    en: "English",
    es: "Spanish",
    mh: "Marshallese",
    de: "German",
    fr: "French",
    ar: "Arabic",
    zh: "Chinese",
    vi: "Vietnamese"
};

const SPEECH_LANG_CODES = {
    en: "en-US",
    es: "es-ES",
    mh: "en-US",
    de: "de-DE",
    fr: "fr-FR",
    ar: "ar-SA",
    zh: "zh-CN",
    vi: "vi-VN"
};

export default function App() {
    const [input, setInput] = useState("");
    const [output, setOutput] = useState("");
    const [source, setSource] = useState("en");
    const [target, setTarget] = useState("es");
    const [isTranslating, setIsTranslating] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [error, setError] = useState("");
    const [medicalTermsCount, setMedicalTermsCount] = useState(0);
    const [browserSupport, setBrowserSupport] = useState({
        speechRecognition: false,
        speechSynthesis: false
    });

    const recognitionRef = useRef(null);
    const sessionTimerRef = useRef(null);

    const [isMobile, setIsMobile] = useState(false);
    const [isTablet, setIsTablet] = useState(false);

    useEffect(() => {
        const checkDevice = () => {
            const width = window.innerWidth;
            setIsMobile(width < 768);
            setIsTablet(width >= 768 && width <= 1024);
        };

        checkDevice();
        window.addEventListener('resize', checkDevice);
        return () => window.removeEventListener('resize', checkDevice);
    }, []);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const speechSynthesis = window.speechSynthesis;

        setBrowserSupport({
            speechRecognition: !!SpeechRecognition,
            speechSynthesis: !!speechSynthesis
        });

        if (speechSynthesis && isMobile) {
            speechSynthesis.getVoices();
            window.addEventListener('voiceschanged', () => {
                speechSynthesis.getVoices();
            });
        }
    }, [isMobile]);

    useEffect(() => {
        if (!input && !output) return;

        if (sessionTimerRef.current) {
            clearTimeout(sessionTimerRef.current);
        }

        sessionTimerRef.current = setTimeout(() => {
            setInput("");
            setOutput("");
            setError("");
            setMedicalTermsCount(0);
            if (window.speechSynthesis) {
                window.speechSynthesis.cancel();
            }
            console.log("Session reset due to inactivity");
        }, 600000);

        return () => {
            if (sessionTimerRef.current) {
                clearTimeout(sessionTimerRef.current);
            }
        };
    }, [input, output]);

    const startListening = useCallback(() => {
        if (!browserSupport.speechRecognition) {
            setError("Speech recognition not supported. Please type instead.");
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.lang = SPEECH_LANG_CODES[source];
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.continuous = false;

        if (isMobile) {
            recognition.interimResults = true;
        }

        recognition.onstart = () => {
            setIsListening(true);
            setError("");
            if (navigator.vibrate) {
                navigator.vibrate(50);
            }
        };

        recognition.onresult = (event) => {
            const transcript = event.results[event.results.length - 1][0].transcript;
            setInput(transcript);

            if (navigator.vibrate) {
                navigator.vibrate([50, 100, 50]);
            }
        };

        recognition.onerror = (event) => {
            console.error("Speech recognition error:", event.error);

            let errorMessage = "Speech error. Please try again.";

            if (event.error === 'no-speech') {
                errorMessage = "No speech detected. Please try again.";
            } else if (event.error === 'network') {
                errorMessage = "Network error. Check your connection.";
            } else if (event.error === 'not-allowed') {
                errorMessage = "Microphone access denied. Enable in settings.";
            }

            setError(errorMessage);
            setIsListening(false);
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        try {
            recognition.start();
            recognitionRef.current = recognition;
        } catch (err) {
            console.error("Failed to start recognition:", err);
            setError("Could not start speech recognition.");
            setIsListening(false);
        }
    }, [source, browserSupport.speechRecognition, isMobile]);

    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
            setIsListening(false);
        }
    }, []);

    const speakOutput = useCallback((text, lang) => {
        if (!browserSupport.speechSynthesis) {
            console.warn("Speech synthesis not available");
            return;
        }

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = SPEECH_LANG_CODES[lang];
        utterance.rate = isMobile ? 0.85 : 0.9;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        if (text.length > 200) {
            const chunks = text.match(/.{1,200}/g) || [text];
            utterance.text = chunks[0];
        } else {
            utterance.text = text;
        }

        utterance.onerror = (event) => {
            console.error("Speech synthesis error:", event);
        };

        utterance.onend = () => {
            if (navigator.vibrate) {
                navigator.vibrate(50);
            }
        };

        window.speechSynthesis.speak(utterance);
    }, [browserSupport.speechSynthesis, isMobile]);

    const translate = async () => {
        if (!input.trim()) {
            setError("Please enter or speak some text first");
            return;
        }

        setIsTranslating(true);
        setError("");
        setOutput("");

        const scrollToOutput = () => {
            if (isMobile) {
                setTimeout(() => {
                    const outputSection = document.querySelector('.output-section');
                    if (outputSection) {
                        outputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }, 300);
            }
        };

        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 30000);

            const response = await fetch(`${API_URL}/translate`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    text: input,
                    source_lang: source,
                    target_lang: target,
                    clinical_context: "eye care"
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `HTTP ${response.status}`);
            }

            const data = await response.json();
            setOutput(data.translated_text);
            setMedicalTermsCount(data.medical_terms_detected || 0);

            if (navigator.vibrate) {
                navigator.vibrate([50, 50, 50]);
            }

            scrollToOutput();
            speakOutput(data.translated_text, target);

        } catch (err) {
            if (err.name === 'AbortError') {
                setError("Translation timed out. Please try again.");
            } else {
                console.error("Translation error:", err);
                setError(`Translation failed: ${err.message}`);
            }

            if (navigator.vibrate) {
                navigator.vibrate(200);
            }
        } finally {
            setIsTranslating(false);
        }
    };

    const handleClear = () => {
        setInput("");
        setOutput("");
        setError("");
        setMedicalTermsCount(0);
        window.speechSynthesis?.cancel();

        if (navigator.vibrate) {
            navigator.vibrate(50);
        }
    };

    const swapLanguages = () => {
        setSource(target);
        setTarget(source);
        if (output) {
            setInput(output);
            setOutput("");
        }

        if (navigator.vibrate) {
            navigator.vibrate(50);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !isTranslating && input.trim()) {
            translate();
        }
    };

    return (
        <div className="app-container">
            <header className="app-header">
                <h1>🏥 Clinical Language Bridge</h1>
                <p className="subtitle">Real-time medical translation for eye care</p>
            </header>

            {(!browserSupport.speechRecognition || !browserSupport.speechSynthesis) && (
                <div className="warning-banner">
                    ⚠️ Limited browser support:
                    {!browserSupport.speechRecognition && " Speech input unavailable."}
                    {!browserSupport.speechSynthesis && " Audio output unavailable."}
                    <br />
                    <small>For full features, use Chrome, Edge, or Safari.</small>
                </div>
            )}

            <div className="main-content">
                <div className="language-controls">
                    <div className="language-selector">
                        <label>From:</label>
                        <select value={source} onChange={e => setSource(e.target.value)}>
                            {Object.entries(LANGUAGES).map(([code, name]) => (
                                <option key={code} value={code}>{name}</option>
                            ))}
                        </select>
                    </div>

                    <button
                        className="swap-btn"
                        onClick={swapLanguages}
                        title="Swap languages"
                        aria-label="Swap languages"
                    >
                        ⇄
                    </button>

                    <div className="language-selector">
                        <label>To:</label>
                        <select value={target} onChange={e => setTarget(e.target.value)}>
                            {Object.entries(LANGUAGES).map(([code, name]) => (
                                <option key={code} value={code}>{name}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="input-section">
                    <div className="section-header">
                        <h3>Input ({LANGUAGES[source]})</h3>
                        {medicalTermsCount > 0 && (
                            <span className="medical-badge">
                                {medicalTermsCount} medical term{medicalTermsCount > 1 ? 's' : ''}
                            </span>
                        )}
                    </div>

                    <textarea
                        rows="5"
                        className="text-input"
                        placeholder={isMobile ? "Tap 🎤 to speak or type..." : "Type or click 🎤 to speak..."}
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={handleKeyPress}
                        disabled={isListening}
                        aria-label="Translation input"
                    />

                    <div className="input-controls">
                        <button
                            className={`voice-btn ${isListening ? 'listening' : ''}`}
                            onClick={isListening ? stopListening : startListening}
                            disabled={!browserSupport.speechRecognition || isTranslating}
                            title={isListening ? "Stop listening" : "Speak to input"}
                            aria-label={isListening ? "Stop listening" : "Start speech input"}
                        >
                            {isListening ? "🎤 Listening..." : "🎤 Speak"}
                        </button>

                        <button
                            className="clear-btn"
                            onClick={handleClear}
                            disabled={isTranslating}
                            title="Clear all"
                            aria-label="Clear input and output"
                        >
                            Clear
                        </button>
                    </div>
                </div>

                <button
                    className="translate-btn"
                    onClick={translate}
                    disabled={isTranslating || !input.trim()}
                    aria-label="Translate text"
                >
                    {isTranslating ? "⏳ Translating..." : "→ Translate"}
                </button>

                {error && (
                    <div className="error-message" role="alert">
                        ❌ {error}
                    </div>
                )}

                {output && (
                    <div className="output-section">
                        <div className="section-header">
                            <h3>Translation ({LANGUAGES[target]})</h3>
                            <button
                                className="speak-btn"
                                onClick={() => speakOutput(output, target)}
                                disabled={!browserSupport.speechSynthesis}
                                title="Speak translation"
                                aria-label="Speak translation aloud"
                            >
                                🔊 Speak
                            </button>
                        </div>

                        <div className="text-output" role="region" aria-label="Translation output">
                            {output}
                        </div>
                    </div>
                )}
            </div>

            <footer className="app-footer">
                <small>
                    Session auto-resets after 10 min • HIPAA-compliant stateless design
                    {!isMobile && " • Press Cmd/Ctrl+Enter to translate"}
                </small>
            </footer>
        </div>
    );
}
