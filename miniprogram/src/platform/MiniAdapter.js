"use strict";

class MiniAdapter {
  static getPlatform() {
    if (typeof wx !== "undefined") {
      return wx;
    }
    if (typeof qq !== "undefined") {
      return qq;
    }
    if (typeof tt !== "undefined") {
      return tt;
    }
    if (typeof my !== "undefined") {
      return my;
    }
    if (typeof swan !== "undefined") {
      return swan;
    }
    return null;
  }

  static getPlatformName() {
    if (typeof wx !== "undefined") {
      return "wx";
    }
    if (typeof qq !== "undefined") {
      return "qq";
    }
    if (typeof tt !== "undefined") {
      return "tt";
    }
    if (typeof my !== "undefined") {
      return "my";
    }
    if (typeof swan !== "undefined") {
      return "swan";
    }
    return "web";
  }

  static getSystemInfoSync() {
    const platform = this.getPlatform();
    if (platform && typeof platform.getSystemInfoSync === "function") {
      try {
        return platform.getSystemInfoSync();
      } catch (error) {
        return {};
      }
    }
    return {
      screenWidth: typeof window !== "undefined" ? window.innerWidth : 1280,
      screenHeight: typeof window !== "undefined" ? window.innerHeight : 720,
      platform: "web"
    };
  }

  static getStorageSync(key) {
    const platform = this.getPlatform();
    if (platform && typeof platform.getStorageSync === "function") {
      try {
        return platform.getStorageSync(key);
      } catch (error) {
        return "";
      }
    }
    if (typeof localStorage !== "undefined") {
      return localStorage.getItem(key) || "";
    }
    return "";
  }

  static setStorageSync(key, value) {
    const platform = this.getPlatform();
    if (platform && typeof platform.setStorageSync === "function") {
      try {
        platform.setStorageSync(key, value);
      } catch (error) {
      }
      return;
    }
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, value);
    }
  }

  static vibrateShort() {
    const platform = this.getPlatform();
    if (platform && typeof platform.vibrateShort === "function") {
      try {
        platform.vibrateShort();
      } catch (error) {
      }
    }
  }

  static onShow(handler) {
    const platform = this.getPlatform();
    if (platform && typeof platform.onShow === "function") {
      platform.onShow(handler);
      return;
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("focus", handler);
    }
  }

  static share(title) {
    const platform = this.getPlatform();
    if (platform && typeof platform.shareAppMessage === "function") {
      try {
        platform.shareAppMessage({
          title: title,
          imageUrl: ""
        });
      } catch (error) {
      }
    }
  }
}

module.exports = MiniAdapter;
