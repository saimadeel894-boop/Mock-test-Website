import { Test, User, UserRole, GradingResult, TestStatus, TestContent } from '../types';

// Static Content for Test 1 so it works without AI generation immediately
const STATIC_TEST_CONTENT: TestContent = {
  readingPassage: "The Great Barrier Reef is the world's largest coral reef system composed of over 2,900 individual reefs and 900 islands stretching for over 2,300 kilometres over an area of approximately 344,400 square kilometres. The reef is located in the Coral Sea, off the coast of Queensland, Australia. The Great Barrier Reef can be seen from outer space and is the world's biggest single structure made by living organisms. This reef structure is composed of and built by billions of tiny organisms, known as coral polyps. It supports a wide diversity of life and was selected as a World Heritage Site in 1981. CNN labeled it one of the seven natural wonders of the world. Queensland National Trust named it a state icon of Queensland. A large part of the reef is protected by the Great Barrier Reef Marine Park, which helps to limit the impact of human use, such as fishing and tourism.",
  readingQuestion: "What is the Great Barrier Reef composed of, and why is it considered significant?",
  writingPrompt: "Some people believe that tourism does more harm than good to natural wonders like the Great Barrier Reef. Others believe it is essential for the economy and awareness. Discuss both views and give your opinion.",
  listeningScript: "Speaker A: Have you ever visited the Great Barrier Reef? \nSpeaker B: Yes, I went there last year. It was absolutely breathtaking. The colors of the coral were unlike anything I've ever seen.\nSpeaker A: I've heard it's in danger due to climate change. Did you see any bleaching?\nSpeaker B: Unfortunately, yes. Our guide pointed out several areas where the coral had turned white. It's really sad to see such a magnificent ecosystem struggling. We need to do more to protect it.\nSpeaker A: I agree. It's a wake-up call for all of us.",
  listeningQuestion: "What concern does Speaker A raise, and how does Speaker B confirm it?",
  listeningAudioBase64: "", // Fallback to script display in UI
  speakingPrompt: "Describe a natural wonder you would like to visit or have visited. Explain why it is important to you."
};

// Initial Seed Data
const DEFAULT_TESTS: Test[] = [
  { 
    id: '1', 
    name: 'Test 01', 
    status: TestStatus.ACTIVE, 
    description: 'General English Proficiency - Reading, Listening, Writing, Speaking', 
    isPremium: false,
    generatedContent: STATIC_TEST_CONTENT
  },
  { 
    id: '2', 
    name: 'Test 02', 
    status: TestStatus.INACTIVE, 
    description: 'Advanced Business English', 
    isPremium: false 
  },
  { 
    id: '3', 
    name: 'Test 03', 
    status: TestStatus.INACTIVE, 
    description: 'Academic Writing & Research', 
    isPremium: false 
  },
  { 
    id: '4', 
    name: 'Test 04', 
    status: TestStatus.INACTIVE, 
    description: 'Science & Technology', 
    isPremium: false 
  },
  { 
    id: '5', 
    name: 'Test 05', 
    status: TestStatus.INACTIVE, 
    description: 'Literature & Arts', 
    isPremium: false 
  },
];

const SEED_ADMIN: User = { email: 'admin@org', name: 'Moderator', role: UserRole.ADMIN, isSubscribed: true };
const SEED_STUDENT: User = { email: 'student@org', name: 'Sample Student', role: UserRole.STUDENT, isSubscribed: false };

// Simulate LocalStorage Database keys
const KEYS = {
  USERS: 'ORG_USERS',
  CREDENTIALS: 'ORG_CREDENTIALS', // New key for passwords
  TESTS: 'ORG_TESTS',
  RESULTS: 'ORG_RESULTS',
  CURRENT_USER: 'ORG_CURRENT_USER'
};

class MockStore {
  private users: User[] = [];
  private credentials: Record<string, string> = {}; // email -> password map
  private tests: Test[] = [];
  private results: GradingResult[] = [];
  private currentUser: User | null = null;

  constructor() {
    this.load();
  }

  private load() {
    try {
        const u = localStorage.getItem(KEYS.USERS);
        const c = localStorage.getItem(KEYS.CREDENTIALS);
        const t = localStorage.getItem(KEYS.TESTS);
        const r = localStorage.getItem(KEYS.RESULTS);
        const cu = localStorage.getItem(KEYS.CURRENT_USER);

        this.users = u ? JSON.parse(u) : [SEED_ADMIN, SEED_STUDENT];
        this.credentials = c ? JSON.parse(c) : {
          'admin@org': 'changeme',
          'student@org': 'student'
        };
        this.tests = t ? JSON.parse(t) : DEFAULT_TESTS;
        this.results = r ? JSON.parse(r) : [];
        this.currentUser = cu ? JSON.parse(cu) : null;
        
        // Ensure initial save if empty
        if (!u) this.saveUsers();
        if (!c) this.saveCredentials();
        if (!t) this.saveTests();
    } catch (e) {
        console.error("Error loading mock store:", e);
        // Fallback to defaults to prevent crash
        this.users = [SEED_ADMIN, SEED_STUDENT];
        this.tests = DEFAULT_TESTS;
        this.results = [];
        this.credentials = { 'admin@org': 'changeme', 'student@org': 'student' };
    }
  }

  private saveUsers() { try { localStorage.setItem(KEYS.USERS, JSON.stringify(this.users)); } catch(e) {} }
  private saveCredentials() { try { localStorage.setItem(KEYS.CREDENTIALS, JSON.stringify(this.credentials)); } catch(e) {} }
  private saveTests() { try { localStorage.setItem(KEYS.TESTS, JSON.stringify(this.tests)); } catch(e) {} }
  private saveResults() { try { localStorage.setItem(KEYS.RESULTS, JSON.stringify(this.results)); } catch(e) {} }
  private saveCurrentUser() { 
    try {
        if (this.currentUser) localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(this.currentUser));
        else localStorage.removeItem(KEYS.CURRENT_USER);
    } catch(e) {}
  }

  // --- Auth ---
  login(email: string, password: string): User | null {
    const user = this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return null;

    const storedPass = this.credentials[user.email];
    if (storedPass && storedPass !== password) {
      return null;
    }
    
    this.currentUser = user;
    this.saveCurrentUser();
    return user;
  }

  signup(email: string, name: string, password?: string): User {
    const existing = this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) return existing; 

    const newUser: User = { email, name, role: UserRole.STUDENT, isSubscribed: false };
    this.users.push(newUser);
    this.saveUsers();

    this.credentials[email] = password || 'password';
    this.saveCredentials();

    this.currentUser = newUser;
    this.saveCurrentUser();
    return newUser;
  }

  logout() {
    this.currentUser = null;
    this.saveCurrentUser();
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  updateUser(email: string, updates: Partial<User>): User | null {
    const index = this.users.findIndex(u => u.email === email);
    if (index === -1) return null;

    this.users[index] = { ...this.users[index], ...updates };
    this.saveUsers();
    
    if (this.currentUser?.email === email) {
      this.currentUser = this.users[index];
      this.saveCurrentUser();
    }
    return this.users[index];
  }

  changePassword(email: string, oldPass: string, newPass: string): boolean {
    const currentPass = this.credentials[email];
    if (currentPass !== oldPass) return false;

    this.credentials[email] = newPass;
    this.saveCredentials();
    return true;
  }

  // --- Tests ---
  getTests(): Test[] {
    return this.tests;
  }

  updateTest(updatedTest: Test) {
    this.tests = this.tests.map(t => t.id === updatedTest.id ? updatedTest : t);
    this.saveTests();
  }

  addTest(test: Test) {
    this.tests.push(test);
    this.saveTests();
  }

  deleteTest(id: string) {
    this.tests = this.tests.filter(t => t.id !== id);
    this.saveTests();
  }

  // --- Subscriptions ---
  subscribeUser() {
    if (!this.currentUser) return;
    this.currentUser.isSubscribed = true;
    this.users = this.users.map(u => u.email === this.currentUser?.email ? { ...u, isSubscribed: true } : u);
    this.currentUser = { ...this.currentUser, isSubscribed: true };
    this.saveUsers();
    this.saveCurrentUser();
  }

  // --- Results & Grading ---
  saveResult(result: GradingResult) {
    this.results.push(result);
    this.saveResults();
    this.simulateEmail(result);
  }

  getResultsForUser(email: string): GradingResult[] {
    return this.results.filter(r => r.studentEmail === email);
  }

  getAllResults(): GradingResult[] {
    return this.results;
  }

  // --- Mock Email ---
  private simulateEmail(result: GradingResult) {
    console.group('%c 📧 [Mock SMTP] Email Sent', 'color: #ef4444; font-weight: bold; font-size: 14px;');
    console.log(`To: admin@org`);
    console.log(`CC: ${result.studentEmail}`);
    console.log(`Subject: New Test Submission from ${result.studentEmail}`);
    console.log(`--- SCORES ---`);
    console.log(`Reading Score: ${result.readingScore}`);
    console.log(`Listening Score: ${result.listeningScore}`);
    console.log(`Writing Score: ${result.writingScore}`);
    console.log(`Speaking Score: ${result.speakingScore}`);
    console.log(`OVERALL BAND: ${result.overallBand}`);
    console.groupEnd();
  }
}

export const mockStore = new MockStore();