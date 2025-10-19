import React, { useState, useEffect, useRef } from "react";
import { getAuth, signOut } from "firebase/auth";
import { app, db } from "../../firebase";
import { useNavigate } from "react-router-dom";
import styles from "./dashboard.module.css";
import axios from "axios";
import { 
  collection, 
  addDoc, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  orderBy, 
  deleteDoc 
} from "firebase/firestore";


// const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;

// OpenRouter API key directly in code
const OPENROUTER_API_KEY = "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";

const Dashboard = () => {
  const auth = getAuth(app);
  const navigate = useNavigate();
  const [idea, setIdea] = useState("");
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState(null);
  const [history, setHistory] = useState([]);
  const [chat, setChat] = useState([]); 
  const [pageLoading, setPageLoading] = useState(true); 
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [showLandingPage, setShowLandingPage] = useState(false);
  const [landingPageCode, setLandingPageCode] = useState("");
  const [generatingLandingPage, setGeneratingLandingPage] = useState(false);
  const [activeTab, setActiveTab] = useState("code"); // "code" or "preview"
  const chatEndRef = useRef(null);

  const scrollToBottom = () => chatEndRef.current?.scrollIntoView({ behavior: "smooth" });

  useEffect(() => {
    const fetchUserData = async () => {
      const user = auth.currentUser;
      if (user) {
        try {
          // Firestore se user ka complete data fetch karo
          const userDocRef = doc(db, "users", user.uid);
          const userSnapshot = await getDoc(userDocRef);
          
          if (userSnapshot.exists()) {
            const userDataFromFirestore = userSnapshot.data();
            setUserData(userDataFromFirestore);
            
            // Agar firestore mein data nahi hai toh auth se basic data use karo
            if (!userDataFromFirestore.firstName) {
              setUserData({
                firstName: user.displayName?.split(' ')[0] || 'User',
                lastName: user.displayName?.split(' ')[1] || '',
                email: user.email,
                phoneNumber: user.phoneNumber || 'Not provided',
                dateOfBirth: 'Not provided'
              });
            }
          } else {
            // Agar document exist nahi karta, toh auth data use karo
            setUserData({
              firstName: user.displayName?.split(' ')[0] || 'User',
              lastName: user.displayName?.split(' ')[1] || '',
              email: user.email,
              phoneNumber: user.phoneNumber || 'Not provided',
              dateOfBirth: 'Not provided'
            });
          }

          // Pitches history fetch karo
          const pitchesRef = collection(doc(db, "users", user.uid), "pitches");
          const q = query(pitchesRef, orderBy("createdAt", "desc"));
          const pitchSnap = await getDocs(q);
          const pitchHistory = pitchSnap.docs.map(doc => ({ 
            id: doc.id, 
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate() || new Date()
          }));
          setHistory(pitchHistory);
          
        } catch (error) {
          console.error("Error fetching user data:", error);
        }
      }
      
      setTimeout(() => {
        setPageLoading(false);
      }, 1500);
    };
    fetchUserData();
  }, [auth]);

  useEffect(scrollToBottom, [chat]);

  const handleLogout = async () => {
    await signOut(auth);
    alert("Logged out successfully 👋");
    navigate("/login");
  };

  // Delete pitch function
  const handleDeletePitch = async (pitchId, e) => {
    e.stopPropagation(); // Prevent triggering load history
    
    if (!window.confirm("Are you sure you want to delete this pitch?")) {
      return;
    }

    setDeletingId(pitchId);
    
    try {
      const user = auth.currentUser;
      if (user) {
        // Delete from Firestore
        await deleteDoc(doc(db, "users", user.uid, "pitches", pitchId));
        
        // Update local state
        setHistory(history.filter(item => item.id !== pitchId));
        
        // If current session is deleted, clear chat
        if (currentSessionId === pitchId) {
          setChat([]);
          setCurrentSessionId(null);
        }
        
        alert("Pitch deleted successfully!");
      }
    } catch (error) {
      console.error("Error deleting pitch:", error);
      alert("Error deleting pitch. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  // Generate landing page code
  const generateLandingPageCode = async (pitchText) => {
    setGeneratingLandingPage(true);
    
    const landingPagePrompt = `
      Create a professional HTML landing page code for a startup based on this pitch:
      
      "${pitchText}"
      
      Requirements:
      - Create a complete, standalone HTML file with CSS and JavaScript
      - Modern, professional design with responsive layout
      - Include sections: Hero, Features, About, Contact
      - Use Tailwind CSS for styling
      - Mobile-responsive design
      - Include call-to-action buttons
      - Clean, professional color scheme
      - SEO-friendly structure
      - Add smooth animations and hover effects
      - Make it visually appealing and modern
      
      Return ONLY the complete HTML code without any explanations or markdown formatting.
    `;

    try {
      const result = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "openai/gpt-4", // Using GPT-4 for better code generation
          messages: [
            { 
              role: "system", 
              content: "You are an expert web developer. Generate clean, professional HTML code with Tailwind CSS. Always return complete, working HTML files with modern designs and responsive layouts." 
            },
            { role: "user", content: landingPagePrompt },
          ],
          temperature: 0.7,
          max_tokens: 2500,
        },
        {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
            "HTTP-Referer": "https://pitchcraft.com",
            "X-Title": "PitchCraft",
          },
          timeout: 45000
        }
      );

      const code = result.data.choices?.[0]?.message?.content || "// Could not generate landing page code";
      setLandingPageCode(code);
      setShowLandingPage(true);
      
    } catch (err) {
      console.error("Landing page generation error:", err);
      alert("Error generating landing page code. Please try again.");
      // Fallback basic landing page code
      const fallbackCode = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Startup Landing Page</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
</head>
<body class="bg-gray-50">
    <!-- Navigation -->
    <nav class="bg-white shadow-lg fixed w-full top-0 z-50">
        <div class="container mx-auto px-6 py-4">
            <div class="flex justify-between items-center">
                <div class="text-2xl font-bold text-blue-600">StartupName</div>
                <div class="hidden md:flex space-x-8">
                    <a href="#home" class="text-gray-600 hover:text-blue-600 transition duration-300">Home</a>
                    <a href="#features" class="text-gray-600 hover:text-blue-600 transition duration-300">Features</a>
                    <a href="#about" class="text-gray-600 hover:text-blue-600 transition duration-300">About</a>
                    <a href="#contact" class="text-gray-600 hover:text-blue-600 transition duration-300">Contact</a>
                </div>
                <button class="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition duration-300">
                    Get Started
                </button>
            </div>
        </div>
    </nav>

    <!-- Hero Section -->
    <section id="home" class="pt-24 pb-20 bg-gradient-to-r from-blue-600 to-purple-700 text-white">
        <div class="container mx-auto px-6 text-center">
            <h1 class="text-5xl md:text-6xl font-bold mb-6 animate-fade-in">Transform Your Ideas Into Reality</h1>
            <p class="text-xl md:text-2xl mb-8 max-w-3xl mx-auto">${pitchText.substring(0, 120)}...</p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
                <button class="bg-white text-blue-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-gray-100 transform hover:scale-105 transition duration-300">
                    Start Free Trial
                </button>
                <button class="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white hover:text-blue-600 transition duration-300">
                    Watch Demo
                </button>
            </div>
        </div>
    </section>

    <!-- Features Section -->
    <section id="features" class="py-20 bg-white">
        <div class="container mx-auto px-6">
            <h2 class="text-4xl font-bold text-center text-gray-800 mb-4">Why Choose Us</h2>
            <p class="text-xl text-center text-gray-600 mb-12">Innovative features that set us apart</p>
            <div class="grid md:grid-cols-3 gap-8">
                <div class="bg-gray-50 p-8 rounded-xl shadow-lg hover:shadow-xl transition duration-300 transform hover:-translate-y-2">
                    <div class="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-6">
                        <i class="fas fa-rocket text-blue-600 text-2xl"></i>
                    </div>
                    <h3 class="text-2xl font-semibold mb-4 text-gray-800">Lightning Fast</h3>
                    <p class="text-gray-600">Blazing fast performance with optimized technology stack.</p>
                </div>
                <div class="bg-gray-50 p-8 rounded-xl shadow-lg hover:shadow-xl transition duration-300 transform hover:-translate-y-2">
                    <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
                        <i class="fas fa-shield-alt text-green-600 text-2xl"></i>
                    </div>
                    <h3 class="text-2xl font-semibold mb-4 text-gray-800">Secure & Reliable</h3>
                    <p class="text-gray-600">Enterprise-grade security with 99.9% uptime guarantee.</p>
                </div>
                <div class="bg-gray-50 p-8 rounded-xl shadow-lg hover:shadow-xl transition duration-300 transform hover:-translate-y-2">
                    <div class="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-6">
                        <i class="fas fa-users text-purple-600 text-2xl"></i>
                    </div>
                    <h3 class="text-2xl font-semibold mb-4 text-gray-800">User Friendly</h3>
                    <p class="text-gray-600">Intuitive interface designed for the best user experience.</p>
                </div>
            </div>
        </div>
    </section>

    <!-- CTA Section -->
    <section class="py-20 bg-gradient-to-r from-blue-600 to-purple-700 text-white">
        <div class="container mx-auto px-6 text-center">
            <h2 class="text-4xl font-bold mb-6">Ready to Get Started?</h2>
            <p class="text-xl mb-8 max-w-2xl mx-auto">Join thousands of satisfied customers and transform your business today.</p>
            <button class="bg-white text-blue-600 px-10 py-4 rounded-lg font-semibold text-lg hover:bg-gray-100 transform hover:scale-105 transition duration-300">
                Get Started Now
            </button>
        </div>
    </section>

    <!-- Footer -->
    <footer class="bg-gray-800 text-white py-12">
        <div class="container mx-auto px-6">
            <div class="grid md:grid-cols-4 gap-8">
                <div>
                    <h3 class="text-xl font-bold mb-4">StartupName</h3>
                    <p class="text-gray-400">Transforming ideas into successful businesses.</p>
                </div>
                <div>
                    <h4 class="font-semibold mb-4">Product</h4>
                    <ul class="space-y-2 text-gray-400">
                        <li><a href="#" class="hover:text-white transition duration-300">Features</a></li>
                        <li><a href="#" class="hover:text-white transition duration-300">Pricing</a></li>
                        <li><a href="#" class="hover:text-white transition duration-300">API</a></li>
                    </ul>
                </div>
                <div>
                    <h4 class="font-semibold mb-4">Company</h4>
                    <ul class="space-y-2 text-gray-400">
                        <li><a href="#" class="hover:text-white transition duration-300">About</a></li>
                        <li><a href="#" class="hover:text-white transition duration-300">Blog</a></li>
                        <li><a href="#" class="hover:text-white transition duration-300">Careers</a></li>
                    </ul>
                </div>
                <div>
                    <h4 class="font-semibold mb-4">Support</h4>
                    <ul class="space-y-2 text-gray-400">
                        <li><a href="#" class="hover:text-white transition duration-300">Help Center</a></li>
                        <li><a href="#" class="hover:text-white transition duration-300">Contact</a></li>
                        <li><a href="#" class="hover:text-white transition duration-300">Status</a></li>
                    </ul>
                </div>
            </div>
            <div class="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
                <p>&copy; 2024 StartupName. All rights reserved.</p>
            </div>
        </div>
    </footer>

    <script>
        // Smooth scrolling
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                document.querySelector(this.getAttribute('href')).scrollIntoView({
                    behavior: 'smooth'
                });
            });
        });

        // Add fade-in animation
        const style = document.createElement('style');
        style.textContent = \`
            @keyframes fade-in {
                from { opacity: 0; transform: translateY(20px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .animate-fade-in {
                animation: fade-in 1s ease-out;
            }
        \`;
        document.head.appendChild(style);
    </script>
</body>
</html>`;
      setLandingPageCode(fallbackCode);
      setShowLandingPage(true);
    } finally {
      setGeneratingLandingPage(false);
    }
  };

  const handleGenerate = async () => {
    if (!idea.trim()) return alert("Please enter your startup idea first!");
    setLoading(true);

    // Add user message to chat
    const userMessage = { role: "user", text: idea };
    const updatedChat = [...chat, userMessage];
    setChat(updatedChat);

    // Clear input field immediately
    setIdea("");

    const prompt = `
      You are a professional startup mentor and pitch deck expert.
      Generate a compelling startup pitch with the following elements:
      
      - A creative and memorable startup name
      - A catchy and impactful tagline
      - A concise 2-3 line investor pitch that highlights the problem, solution, and unique value proposition
      
      Based on this idea: "${idea}"
      
      Format your response in a clear, structured way that's easy to read.
    `;

    try {
      const result = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "openai/gpt-3.5-turbo",
          messages: [
            { 
              role: "system", 
              content: "You are an expert startup mentor and pitch consultant. You help entrepreneurs create compelling startup names, taglines, and investor pitches. Always provide creative, professional, and actionable advice." 
            },
            { role: "user", content: prompt },
          ],
          temperature: 0.8,
          max_tokens: 1000,
        },
        {
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
            "HTTP-Referer": "https://pitchcraft.com",
            "X-Title": "PitchCraft",
          },
          timeout: 30000
        }
      );

      const text = result.data.choices?.[0]?.message?.content || "Sorry, I couldn't generate a pitch at the moment. Please try again!";

      // Add AI response to chat
      const aiMessage = { role: "ai", text };
      setChat([...updatedChat, aiMessage]);

      const user = auth.currentUser;
      if (user) {
        // Only save to history if it's a new session (currentSessionId is null)
        if (!currentSessionId) {
          const docRef = await addDoc(collection(doc(db, "users", user.uid), "pitches"), {
            idea,
            aiResponse: text,
            createdAt: new Date(),
            sessionId: Date.now().toString(),
            // User data bhi save karo pitch ke saath
            userInfo: {
              userId: user.uid,
              userName: userData ? `${userData.firstName} ${userData.lastName}` : 'Unknown User',
              userEmail: userData?.email || user.email
            }
          });
          setCurrentSessionId(docRef.id);
          setHistory([{ 
            id: docRef.id, 
            idea, 
            aiResponse: text, 
            createdAt: new Date() 
          }, ...history]);
        }
      }

    } catch (err) {
      console.error("API Error:", err);
      
      let errorMessage = "Error generating pitch. ";
      
      if (err.response) {
        if (err.response.status === 401) {
          errorMessage += "Invalid API key. Please check your OpenRouter API key.";
        } else if (err.response.status === 429) {
          errorMessage += "Rate limit exceeded. Please try again later.";
        } else if (err.response.status === 500) {
          errorMessage += "Server error. Please try again later.";
        } else {
          errorMessage += `Server error: ${err.response.status}`;
        }
      } else if (err.request) {
        errorMessage += "Network error. Please check your internet connection.";
      } else {
        errorMessage += "Unexpected error occurred.";
      }
      
      // alert(errorMessage);
      
      const fallbackResponse = `Based on your idea: "${idea}"

Startup Name: IdeaCraft Pro
Tagline: "Turning Ideas into Investible Ventures"
Pitch: ${idea} - This innovative solution addresses a growing market need with potential for significant disruption and scalability.`;

      // Add fallback response to chat
      const aiMessage = { role: "ai", text: fallbackResponse };
      setChat([...updatedChat, aiMessage]);
    }

    setLoading(false);
  };

  const handleLoadHistory = (item) => {
    setChat([
      { role: "user", text: item.idea },
      { role: "ai", text: item.aiResponse },
    ]);
    setCurrentSessionId(item.id);
  };

  const handleNewChat = () => {
    setChat([]);
    setCurrentSessionId(null);
    setIdea("");
    setShowLandingPage(false);
    setLandingPageCode("");
    setActiveTab("code");
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text).then(() => {
      alert("Code copied to clipboard!");
    }).catch(err => {
      console.error("Failed to copy: ", err);
    });
  };

  const downloadCode = () => {
    const blob = new Blob([landingPageCode], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'landing-page.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Create preview URL from code
  const getPreviewUrl = () => {
    const blob = new Blob([landingPageCode], { type: 'text/html' });
    return URL.createObjectURL(blob);
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString || dateString === 'Not provided') return 'Not provided';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  // Format relative time (e.g., "2 hours ago")
  const formatRelativeTime = (date) => {
    if (!date) return 'Unknown';
    
    try {
      const now = new Date();
      const targetDate = new Date(date);
      const diffInHours = Math.floor((now - targetDate) / (1000 * 60 * 60));
      
      if (diffInHours < 1) return 'Just now';
      if (diffInHours < 24) return `${diffInHours}h ago`;
      if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
      return formatDate(date);
    } catch {
      return 'Invalid date';
    }
  };

  // Page Loading Screen
  if (pageLoading) {
    return (
      <div className={styles.pageLoader}>
        <div className={styles.logoLoaderContainer}>
          <div className={styles.animatedLogo}>
            <img 
              src="/logo.png" 
              alt="PitchCraft Logo" 
              className={styles.loaderLogo}
            />
          </div>
          <div className={styles.loadingBar}>
            <div className={styles.loadingProgress}></div>
          </div>
          <p className={styles.loadingText}>Preparing your pitch deck...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.dashboardContainer} ${loading ? styles.loadingBackground : ''}`}>
      <div className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <h3>Pitch History</h3>
          <button className={styles.newChat} onClick={handleNewChat}>+ New Chat</button>
        </div>
        
        <div className={styles.history}>
          {history.length > 0 ? (
            history.map((item) => (
              <div 
                key={item.id} 
                className={`${styles.historyItem} ${currentSessionId === item.id ? styles.activeHistoryItem : ''}`} 
                onClick={() => handleLoadHistory(item)}
              >
                <div className={styles.historyContent}>
                  <div className={styles.historyTitle}>
                    <strong>💡 {item.idea.substring(0, 50)}{item.idea.length > 50 ? '...' : ''}</strong>
                  </div>
                  <div className={styles.historyMeta}>
                    <span className={styles.historyTime}>
                      {formatRelativeTime(item.createdAt)}
                    </span>
                    <button 
                      className={styles.deleteButton}
                      onClick={(e) => handleDeletePitch(item.id, e)}
                      disabled={deletingId === item.id}
                      title="Delete pitch"
                    >
                      {deletingId === item.id ? '🗑️' : '❌'}
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className={styles.noHistory}>
              <p>No pitch history yet</p>
              <p>Start by generating your first pitch!</p>
            </div>
          )}
        </div>
        
        {/* User Profile Section in Sidebar */}
        {userData && (
          <div className={styles.userProfile}>
            <h4>👤 User Profile</h4>
            <div className={styles.profileInfo}>
              <p><strong>Name:</strong> {userData.firstName} {userData.lastName}</p>
              <p><strong>Email:</strong> {userData.email}</p>
              <p><strong>Phone:</strong> {userData.phoneNumber || 'Not provided'}</p>
              <p><strong>DOB:</strong> {formatDate(userData.dateOfBirth)}</p>
            </div>
          </div>
        )}
        <br />
        <button className={styles.logout} onClick={handleLogout}>🚪 Logout</button>
      </div>

      <div className={styles.chatArea}>
        <div className={styles.chatHeader}>
          <div className={styles.logoContainer}>
            <img 
              src="/logo.png" 
              alt="PitchCraft Logo" 
              className={`${styles.logo} ${loading ? styles.logoLoading : ''}`} 
            />
            {loading && <div className={styles.loadingSpinner}></div>}
          </div>
          
          <h2>PITCHCRAFT</h2>
          {userData && (
            <div className={styles.welcomeSection}>
              <p className={styles.userEmail}>Welcome, {userData.firstName}!</p>
            </div>
          )}
        </div>

        {!showLandingPage ? (
          <>
            <div className={styles.inputWrapperVertical}>
              <input
                type="text"
                placeholder="Describe your startup idea 💡"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                className={styles.searchBarVertical}
                onKeyDown={(e) => e.key === "Enter" && !loading && handleGenerate()}
                disabled={loading}
              />
              <button 
                onClick={handleGenerate} 
                disabled={loading || !idea.trim()} 
                className={`${styles.generateBtnVertical} ${loading ? styles.generateBtnLoading : ''}`}
              >
                {loading ? (
                  <div className={styles.buttonContent}>
                    <span className={styles.loadingDots}></span>
                    Generating
                  </div>
                ) : (
                  "🚀 Generate Pitch"
                )}
              </button>
            </div>

            <div className={styles.chatWindow}>
              {chat.length > 0 ? (
                <>
                  {chat.map((msg, index) => (
                    <div key={index} className={msg.role === "user" ? styles.userBubble : styles.aiBubble}>
                      <div className={styles.messageContent}>
                        {msg.text}
                      </div>
                      <div className={styles.messageTime}>
                        {msg.role === "user" ? "You" : "PitchCraft"}
                      </div>
                      {msg.role === "ai" && chat.length === index + 1 && (
                        <div className={styles.landingPageActions}>
                          <button 
                            onClick={() => generateLandingPageCode(msg.text)}
                            disabled={generatingLandingPage}
                            className={styles.landingPageBtn}
                          >
                            {generatingLandingPage ? (
                              <div className={styles.buttonContent}>
                                <span className={styles.loadingDots}></span>
                                Generating Landing Page...
                              </div>
                            ) : (
                              "🌐 Generate Landing Page"
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {loading && (
                    <div className={styles.typingIndicator}>
                      <div className={styles.typingDots}>
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                      <p>Creating your perfect pitch...</p>
                    </div>
                  )}
                </>
              ) : (
                <div className={styles.welcomeMessage}>
                  <h3>🚀 Welcome to PitchCraft!</h3>
                  <p>Describe your startup idea above and I'll help you create:</p>
                  <ul>
                    <li>✨ Creative startup name</li>
                    <li>🎯 Catchy tagline</li>
                    <li>📈 Investor-ready pitch</li>
                    <li>🌐 Professional landing page with preview</li>
                  </ul>
                  <p><em>Example: "A food delivery app for healthy office lunches"</em></p>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          </>
        ) : (
          <div className={styles.landingPageContainer}>
            <div className={styles.landingPageHeader}>
              <h3>🚀 Your Professional Landing Page</h3>
              <p>Complete HTML code with live preview - Ready to launch!</p>
              <div className={styles.codeActions}>
                <button 
                  onClick={() => copyToClipboard(landingPageCode)}
                  className={styles.copyBtn}
                >
                  📋 Copy Code
                </button>
                <button 
                  onClick={downloadCode}
                  className={styles.downloadBtn}
                >
                  ⬇️ Download HTML
                </button>
                <button 
                  onClick={() => setShowLandingPage(false)}
                  className={styles.backBtn}
                >
                  ← Back to Chat
                </button>
              </div>

              {/* Tab Navigation */}
              <div className={styles.tabNavigation}>
                <button 
                  className={`${styles.tabButton} ${activeTab === 'code' ? styles.activeTab : ''}`}
                  onClick={() => setActiveTab('code')}
                >
                  📝 Source Code
                </button>
                <button 
                  className={`${styles.tabButton} ${activeTab === 'preview' ? styles.activeTab : ''}`}
                  onClick={() => setActiveTab('preview')}
                >
                  👁️ Live Preview
                </button>
              </div>
            </div>
            
            {activeTab === 'code' ? (
              <div className={styles.codeContainer}>
                <pre className={styles.codeBlock}>
                  <code>{landingPageCode}</code>
                </pre>
              </div>
            ) : (
              <div className={styles.previewContainer}>
                <iframe 
                  src={getPreviewUrl()}
                  className={styles.previewFrame}
                  title="Landing Page Preview"
                  sandbox="allow-scripts allow-same-origin"
                />
                <div className={styles.previewNotice}>
                  <p>💡 <strong>Preview Mode:</strong> This is a live preview of your landing page. Some features may be limited in this embedded view.</p>
                </div>
              </div>
            )}
            
            <div className={styles.landingPagePreview}>
              <h4>🎯 Next Steps</h4>
              <div className={styles.featureGrid}>
                <div className={styles.featureItem}>
                  <div className={styles.featureIcon}>📁</div>
                  <h5>Save & Deploy</h5>
                  <p>Download the HTML file and upload to any web hosting service</p>
                </div>
                <div className={styles.featureItem}>
                  <div className={styles.featureIcon}>🎨</div>
                  <h5>Customize</h5>
                  <p>Edit the code to match your brand colors and content</p>
                </div>
                <div className={styles.featureItem}>
                  <div className={styles.featureIcon}>📱</div>
                  <h5>Mobile Ready</h5>
                  <p>Fully responsive design that works on all devices</p>
                </div>
                <div className={styles.featureItem}>
                  <div className={styles.featureIcon}>⚡</div>
                  <h5>Fast Loading</h5>
                  <p>Optimized for performance and SEO</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;