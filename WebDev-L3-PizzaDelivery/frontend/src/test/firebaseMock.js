const ALLOWED_USER_PROFILE_FIELDS = new Set([
  "name",
  "email",
  "phone",
  "defaultAddress",
  "rewardsPoints",
  "createdAt",
  "updatedAt",
]);

const users = new Map();
const documents = new Map();
const listeners = new Set();

let currentUser = null;
let uidCounter = 0;
let deferAuthEmission = false;

export const persistenceCalls = [];
export const passwordResetCalls = [];
export const verificationCalls = [];

export const browserLocalPersistence = { type: "LOCAL" };
export const browserSessionPersistence = { type: "SESSION" };

function buildAuthUserObject(record) {
  if (!record) return null;
  return {
    uid: record.uid,
    email: record.email,
    displayName: record.displayName || "",
    emailVerified: Boolean(record.emailVerified),
    getIdToken: async () => `token:${record.uid}`,
    getIdTokenResult: async () => ({
      claims: { admin: Boolean(record.admin) },
    }),
    reload: async () => {
      const latest = users.get(record.email);
      if (latest && currentUser?.uid === latest.uid) {
        currentUser = buildAuthUserObject(latest);
      }
    },
  };
}

export const mockAuth = {
  get currentUser() {
    return currentUser ? buildAuthUserObject(users.get(currentUser.email) || currentUser) : null;
  },
};

export const mockDb = { type: "mock-firestore" };
export const mockStorage = { type: "mock-storage" };

const notifyListeners = () => {
  const snapshot = mockAuth.currentUser;
  listeners.forEach((callback) => callback(snapshot));
};

export function resetFirebaseMock() {
  users.clear();
  documents.clear();
  listeners.clear();
  persistenceCalls.length = 0;
  passwordResetCalls.length = 0;
  verificationCalls.length = 0;
  currentUser = null;
  uidCounter = 0;
  deferAuthEmission = false;
}

export function seedMockUser({
  uid = `uid-${++uidCounter}`,
  email,
  password = "password123",
  displayName = "",
  emailVerified = true,
  admin = false,
  profile = null,
}) {
  const record = { uid, email, password, displayName, emailVerified, admin };
  users.set(email, record);
  if (profile) {
    documents.set(`users/${uid}`, { ...profile });
  }
  return buildAuthUserObject(record);
}

export function setMockUserVerified(email, verified = true) {
  const existing = users.get(email);
  if (existing) {
    existing.emailVerified = verified;
    if (currentUser?.email === email) {
      currentUser = buildAuthUserObject(existing);
    }
  }
}

export function setMockCurrentUser(user) {
  if (!user) {
    currentUser = null;
    return;
  }
  const existing = users.get(user.email);
  if (existing) {
    currentUser = buildAuthUserObject(existing);
  } else {
    currentUser = user;
  }
}

export function setDeferAuthEmission(defer) {
  deferAuthEmission = defer;
}

export function emitAuthState(user = currentUser) {
  setMockCurrentUser(user);
  notifyListeners();
}

export function getMockDocument(path) {
  const value = documents.get(path);
  return value ? { ...value } : null;
}

export function getMockUserByToken(token) {
  const uid = token.replace(/^token:/, "");
  for (const record of users.values()) {
    if (record.uid === uid) return record;
  }
  return null;
}

export const authMockModule = {
  browserLocalPersistence,
  browserSessionPersistence,
  setPersistence: async (_auth, persistence) => {
    persistenceCalls.push(persistence);
  },
  onAuthStateChanged: (_auth, callback) => {
    listeners.add(callback);
    if (!deferAuthEmission) {
      queueMicrotask(() => {
        if (listeners.has(callback)) {
          callback(mockAuth.currentUser);
        }
      });
    }
    return () => {
      listeners.delete(callback);
    };
  },
  createUserWithEmailAndPassword: async (_auth, email, password) => {
    if (users.has(email)) {
      const error = new Error("Email already in use");
      error.code = "auth/email-already-in-use";
      throw error;
    }
    const record = {
      uid: `uid-${++uidCounter}`,
      email,
      password,
      displayName: "",
      emailVerified: false,
      admin: false,
    };
    users.set(email, record);
    currentUser = buildAuthUserObject(record);
    notifyListeners();
    return { user: buildAuthUserObject(record) };
  },
  signInWithEmailAndPassword: async (_auth, email, password) => {
    const record = users.get(email);
    if (!record || record.password !== password) {
      const error = new Error("Invalid credentials");
      error.code = "auth/invalid-credential";
      throw error;
    }
    currentUser = buildAuthUserObject(record);
    notifyListeners();
    return { user: buildAuthUserObject(record) };
  },
  sendEmailVerification: async (user) => {
    verificationCalls.push(user?.email || "");
  },
  signOut: async () => {
    currentUser = null;
    notifyListeners();
  },
  sendPasswordResetEmail: async (_auth, email) => {
    passwordResetCalls.push(email);
  },
  deleteUser: async (user) => {
    if (user?.email) {
      users.delete(user.email);
    }
    if (currentUser?.uid === user?.uid) {
      currentUser = null;
      notifyListeners();
    }
  },
};

export const firestoreMockModule = {
  doc: (_db, ...segments) => ({ path: segments.join("/") }),
  serverTimestamp: () => "MOCK_SERVER_TIMESTAMP",
  getDoc: async (ref) => {
    const data = documents.get(ref.path);
    return {
      exists: () => Boolean(data),
      data: () => (data ? { ...data } : undefined),
    };
  },
  setDoc: async (ref, data, options) => {
    if (ref.path.startsWith("users/")) {
      const invalidKeys = Object.keys(data).filter(
        (key) => !ALLOWED_USER_PROFILE_FIELDS.has(key),
      );
      if (invalidKeys.length > 0) {
        const error = new Error(
          `Firestore rule violation: disallowed user profile keys (${invalidKeys.join(", ")})`,
        );
        error.code = "permission-denied";
        throw error;
      }
    }

    const existing = documents.get(ref.path) || {};
    documents.set(
      ref.path,
      options?.merge ? { ...existing, ...data } : { ...data },
    );
  },
};
