import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";

export type AppLanguage = "zh-TW" | "en-US";
const LANGUAGE_STORAGE_KEY = "picklesmart_language";

type Dictionary = Record<string, string>;

const en: Dictionary = {
  "社區匹克球智慧分組": "Community Pickleball Smart Grouping",
  "今日活動": "Today's Activity", "今天": "Today", "社區晨間歡樂打": "Community Morning Pickleball",
  "社區多功能球場": "Community Multi-purpose Courts", "休閒同樂": "Recreation & Social Play",
  "今日參加人數": "Today's Players", "一起享受球場時光": "Enjoy your time on the court",
  "位": "players", "我要參加": "Join Activity", "加入並報到": "Add & Check In", "新增今日球友": "Add Player",
  "姓名會直接加入今日名單，並供智慧分組使用。": "The player will be added to today's list and used for Smart Grouping.",
  "請輸入姓名": "Enter player name", "球技程度": "Skill Level", "性別": "Gender", "女": "Female", "男": "Male", "暫不加入": "Cancel",
  "快速功能": "Quick Actions", "今日分組": "Today's Groups", "輪轉排程": "Rotation Schedule", "示範教學": "Demo Mode", "活動回饋": "Feedback",
  "查看今日分組功能入口": "Open today's groups", "查看輪轉排程功能入口": "Open rotation schedule", "使用示範玩家體驗完整分組與輪轉流程": "Try the complete flow with demo players", "查看活動回饋功能入口": "Open feedback",
  "程式開發者：陳品言": "Developer: Chen Pin-yan", "歡迎使用 PickleSmart": "Welcome to PickleSmart",
  "已保留球友": "Saved players", "可從「球友資料」加入今日活動": "Add them to today's activity from Players",
  "球友資料": "Players", "已保留球友可手動加入下一場活動": "Saved players can be added to the next activity manually",
  "球友資料庫共有": "The player directory has", "球友不會自動參加下一場，請在此主動加入。": "Players do not join automatically; add them here when needed.",
  "尚未保留球友": "No saved players", "查看球友資料": "View Players", "回到首頁": "Back to Home", "加入活動": "Join Activity", "已加入": "Added", "名單已鎖定": "Roster locked",
  "正式": "Official", "正式活動": "Official Activity", "今日活動正式名單": "Today's Official Roster", "總參加": "Total Players", "已報到": "Checked In", "未報到": "Not Checked In", "報到": "Check In",
  "確認今日球員": "Confirm Players", "名單已確認，可開始分組。": "Roster confirmed. Ready for grouping.", "智慧分組": "Smart Grouping", "開始智慧分組": "Generate Groups", "重新分組": "Regroup", "確認分組": "Confirm Groups",
  "活動負荷": "Activity Load", "自覺用力程度（RPE）": "Rating of Perceived Exertion (RPE)", "尚未填寫": "Not entered", "選擇 6–20，系統會自動判定活動負荷。": "Choose 6–20; the system will classify activity load automatically.",
  "低負荷": "Low Load", "輕度負荷": "Light Load", "中度負荷": "Moderate Load", "高負荷": "High Load", "極高負荷": "Very High Load",
  "輪休": "Rest", "本輪輪休": "Resting Players", "目前輪次": "Current Round", "第 1 輪": "Round 1", "第 2 輪": "Round 2", "第 3 輪": "Round 3", "第 4 輪": "Round 4",
  "球場": "Court", "位球友": "players", "輪次": "Rounds", "本輪上場": "On Court", "查看完整排程": "View Full Schedule", "只看本輪": "Current Round Only", "完成本輪": "Complete Round", "重新產生輪轉": "Regenerate Rotation", "結束比賽": "Finish Match", "示範排程摘要": "Rotation Summary",
  "本次比賽已結束": "Match Finished", "今日活動已完成，下一場活動會從空白名單重新開始。": "Today's activity is complete. The next activity starts with an empty roster.", "本次參加": "Participants", "完成輪數": "Rounds Completed", "活動狀態": "Activity Status", "已完成": "Completed", "已結束": "Finished", "輪": "rounds", "已保留的球友共有": "Saved players:", "僅存在本機球友資料中；他們不會自動成為下一場活動的參加者。": "They are stored on this device and will not join the next activity automatically.",
  "NPC 練習環境，不會影響今日活動": "NPC practice environment; it does not affect today's activity.", "選擇示範情境": "Choose a Demo Scenario", "示範 12 人": "12-player Demo", "示範 13 人": "13-player Demo", "全部示範報到": "Check In All Demo Players", "確認示範名單": "Confirm Demo Roster", "示範名單已確認": "Demo Roster Confirmed", "開始示範智慧分組": "Start Demo Smart Grouping", "確認示範分組": "Confirm Demo Groups", "四輪示範輪轉": "Four-Round Demo Rotation",
  "中文": "中文", "English": "English", "語言": "Language", "返回首頁": "Back to Home", "至少需要 2 位球友已報到，才能確認今日球員。": "At least 2 checked-in players are required to confirm the roster.",
  "功能將在下一階段開放。": "This feature will be available in a later phase.", "今日名單已確認；請由主持人返回分組流程後再調整球員名單。": "Today's roster is confirmed; return to the grouping flow to make changes.", "新球友已加入並完成報到，今日名單與智慧分組會使用這位球友資料。": "The new player was added and checked in; today's roster and Smart Grouping will use this player.", "本輪已報到": "Checked in this round", "示範 NPC 名單": "Demo NPC Roster", "示範分組結果": "Demo Grouping Results", "示範總人數": "Demo Total", "結束正式活動時選擇「保留球友」，資料才會出現在這裡。": "Choose Save Players when finishing an official activity to show them here.", "總參加人數": "Total Players", "請先輸入新球友姓名。": "Enter the new player's name first.", "請輸入新球友姓名，加入後會自動標示為已報到。": "Enter a new player's name; they will be checked in automatically.",
  "此頁的玩家、報到、輪休、分組與輪轉均為示範資料，與正式活動完全分離。": "All players, check-ins, rests, groups, and rotations on this page are demo data and fully separate from the official activity.", "標準 12 人：全員上場並展示四輪輪轉。": "Standard 12 players: everyone plays and the four-round rotation is shown.", "13 人：主持人先選 1 位輪休，再讓 12 人上場。": "13 players: the host selects 1 player to rest, then 12 players take the court.",
  "請逐位點選「報到」，再確認今日球員。": "Check in each player, then confirm today's roster.", "目前人數不足 12 人，仍可進行分組。": "Fewer than 12 players are present; grouping is still available.", "今日球員已確認": "Players Confirmed", "至少 2 位已報到（目前": "At least 2 checked in (currently", "位）": "players)", "本次智慧分組原則": "Smart Grouping Principles", "依已確認球員，盡量維持兩組人數平均": "Keep the two groups as balanced as possible", "球技程度盡量平均": "Balance skill levels", "減少與上一輪重複同組": "Reduce repeated groupings", "支援男女混合安排": "Support mixed-gender groups", "確認名單後智慧分組": "Confirm roster to generate groups",
  "請先確認今日球員名單，再開始智慧分組。": "Confirm today's roster before starting Smart Grouping.",
};

const zh: Dictionary = {};

const I18nContext = createContext<{ language: AppLanguage; setLanguage: (language: AppLanguage) => void; tr: (text: string) => string } | null>(null);

export function AppLanguageProvider({ children }: PropsWithChildren) {
  const [language, setLanguageState] = useState<AppLanguage>("zh-TW");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY).then((value) => {
      if (value === "en-US" || value === "zh-TW") setLanguageState(value);
    }).catch(() => undefined).finally(() => setReady(true));
  }, []);

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const tr = useCallback((text: string) => language === "en-US" ? (en[text] ?? text) : (zh[text] ?? text), [language]);
  const value = useMemo(() => ({ language, setLanguage, tr }), [language, setLanguage, tr]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used within AppLanguageProvider");
  return context;
}

export function translateActivityLoad(level: string, language: AppLanguage) {
  const labels: Record<string, [string, string]> = {
    L1: ["低負荷", "Low Load"], L2: ["輕度負荷", "Light Load"], L3: ["中度負荷", "Moderate Load"], L4: ["高負荷", "High Load"], L5: ["極高負荷", "Very High Load"],
  };
  return labels[level]?.[language === "en-US" ? 1 : 0] ?? level;
}
