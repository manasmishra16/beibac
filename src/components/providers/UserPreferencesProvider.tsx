"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

interface UserPreferencesContextValue {
  wishlist: string[];
  bookmarks: string[];
  recentlyViewed: string[];
  searchOpen: boolean;
  toggleWishlist: (slug: string) => void;
  isWishlisted: (slug: string) => boolean;
  toggleBookmark: (slug: string) => void;
  isBookmarked: (slug: string) => boolean;
  recordProductView: (slug: string) => void;
  setSearchOpen: (open: boolean) => void;
}

const STORAGE_KEY = "beibac-user-prefs-v1";

const UserPreferencesContext =
  createContext<UserPreferencesContextValue | null>(null);

export function UserPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage safely after mount
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<{
            wishlist: string[];
            bookmarks: string[];
            recentlyViewed: string[];
          }>;
          if (Array.isArray(parsed.wishlist)) setWishlist(parsed.wishlist);
          if (Array.isArray(parsed.bookmarks)) setBookmarks(parsed.bookmarks);
          if (Array.isArray(parsed.recentlyViewed)) {
            setRecentlyViewed(parsed.recentlyViewed);
          }
        }
      } catch {
        // Ignore storage errors
      }
      setHydrated(true);
    });

    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ wishlist, bookmarks, recentlyViewed })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist, bookmarks, recentlyViewed, hydrated]);

  // Global Ctrl/Cmd + K shortcut for search overlay
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const toggleWishlist = useCallback((slug: string) => {
    setWishlist((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev]
    );
  }, []);

  const isWishlisted = useCallback(
    (slug: string) => wishlist.includes(slug),
    [wishlist]
  );

  const toggleBookmark = useCallback((slug: string) => {
    setBookmarks((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [slug, ...prev]
    );
  }, []);

  const isBookmarked = useCallback(
    (slug: string) => bookmarks.includes(slug),
    [bookmarks]
  );

  const recordProductView = useCallback((slug: string) => {
    setRecentlyViewed((prev) => {
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 6);
      return next;
    });
  }, []);

  return (
    <UserPreferencesContext.Provider
      value={{
        wishlist,
        bookmarks,
        recentlyViewed,
        searchOpen,
        toggleWishlist,
        isWishlisted,
        toggleBookmark,
        isBookmarked,
        recordProductView,
        setSearchOpen,
      }}
    >
      {children}
    </UserPreferencesContext.Provider>
  );
}

export function useUserPreferences(): UserPreferencesContextValue {
  const ctx = useContext(UserPreferencesContext);
  if (!ctx) {
    throw new Error(
      "useUserPreferences must be used within a UserPreferencesProvider"
    );
  }
  return ctx;
}
