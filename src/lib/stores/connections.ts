import { writable } from "svelte/store";
import { invoke } from "@tauri-apps/api/core";
import type { ConnectionProfile, ConnectionProfilesState } from "$lib/types";

const STORAGE_KEY = "mqttify-connections";

const defaultState: ConnectionProfilesState = {
  profiles: [],
  activeProfileId: null,
  isLoading: false,
};

function createConnectionsStore() {
  const { subscribe, set, update } = writable<ConnectionProfilesState>(defaultState);

  // Load from localStorage on initialization
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        set({ ...defaultState, ...parsed });
      } catch (e) {
        console.error("Failed to load connections:", e);
        // Try to migrate from legacy connection settings
        migrateLegacyConnection();
      }
    } else {
      // Try to migrate from legacy connection settings
      migrateLegacyConnection();
    }
  }

  async function migrateLegacyConnection() {
    // Create a default profile from the old hardcoded settings
    const defaultProfile: ConnectionProfile = {
      id: "default-legacy",
      name: "Default Connection",
      host: "test.mosquitto.org",
      port: 1883,
      client_id: "mqttify_tester",
      created_at: Date.now(),
      is_active: false,
    };
    
    update(state => ({
      ...state,
      profiles: [defaultProfile],
      activeProfileId: defaultProfile.id,
    }));
    
    saveToLocalStorage();
  }

  function saveToLocalStorage() {
    update(state => {
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
      return state;
    });
  }

  async function loadProfiles(): Promise<void> {
    update(state => ({ ...state, isLoading: true }));

    try {
      // Try to load from backend first
      const backendProfiles = await invoke<ConnectionProfile[]>("get_connection_profiles");

      if (backendProfiles.length > 0) {
        update(state => ({
          ...state,
          profiles: backendProfiles,
          isLoading: false,
        }));

        saveToLocalStorage();
      } else {
        // Backend is empty, keep localStorage profiles
        update(state => ({ ...state, isLoading: false }));
      }
    } catch (error) {
      console.error("Failed to load profiles from backend:", error);
      // Fall back to localStorage
      update(state => ({ ...state, isLoading: false }));
    }
  }

  async function saveProfile(profile: ConnectionProfile): Promise<void> {
    try {
      await invoke("save_connection_profile", { profile });
      
      update(state => ({
        ...state,
        profiles: state.profiles.some(p => p.id === profile.id)
          ? state.profiles.map(p => p.id === profile.id ? profile : p)
          : [...state.profiles, profile],
      }));
      
      saveToLocalStorage();
    } catch (error) {
      console.error("Failed to save profile:", error);
      // Save to localStorage as fallback
      update(state => ({
        ...state,
        profiles: state.profiles.some(p => p.id === profile.id)
          ? state.profiles.map(p => p.id === profile.id ? profile : p)
          : [...state.profiles, profile],
      }));
      saveToLocalStorage();
    }
  }

  async function deleteProfile(id: string): Promise<void> {
    try {
      await invoke("delete_connection_profile", { id });
      
      update(state => ({
        ...state,
        profiles: state.profiles.filter(p => p.id !== id),
        activeProfileId: state.activeProfileId === id ? null : state.activeProfileId,
      }));
      
      saveToLocalStorage();
    } catch (error) {
      console.error("Failed to delete profile:", error);
      // Delete from localStorage as fallback
      update(state => ({
        ...state,
        profiles: state.profiles.filter(p => p.id !== id),
        activeProfileId: state.activeProfileId === id ? null : state.activeProfileId,
      }));
      saveToLocalStorage();
    }
  }

  async function setActiveProfile(id: string): Promise<void> {
    try {
      await invoke("switch_to_profile", { id });
      
      update(state => ({
        ...state,
        activeProfileId: id,
        profiles: state.profiles.map(p => ({
          ...p,
          is_active: p.id === id,
          last_used: p.id === id ? Date.now() : p.last_used,
        })),
      }));
      
      saveToLocalStorage();
    } catch (error) {
      console.error("Failed to switch profile:", error);
      // Update locally as fallback
      update(state => ({
        ...state,
        activeProfileId: id,
        profiles: state.profiles.map(p => ({
          ...p,
          is_active: p.id === id,
          last_used: p.id === id ? Date.now() : p.last_used,
        })),
      }));
      saveToLocalStorage();
    }
  }

  function getActiveProfile(): ConnectionProfile | null {
    let activeProfile: ConnectionProfile | null = null;
    subscribe(state => {
      activeProfile = state.profiles.find(p => p.id === state.activeProfileId) || null;
    })();
    return activeProfile;
  }

  return {
    subscribe,
    loadProfiles,
    saveProfile,
    deleteProfile,
    setActiveProfile,
    getActiveProfile,
    saveToLocalStorage,
  };
}

export const connectionsStore = createConnectionsStore();