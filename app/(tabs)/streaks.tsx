import React, { useState, useEffect } from "react";
import { View,StyleSheet, ScrollView } from "react-native";
import { client, COMPLETIONS_COLLECTION_ID, DATABASE_ID, databases, RealtimeResponse } from "@/lib/appwrite";
import { useAuth } from "@/lib/auth-context";
import { Habit, HabitCompletion } from "@/types/database.type";
import { Query } from "react-native-appwrite";
import { Card, Text, } from "react-native-paper";

export default function StreaksScreen() {
  const [habits, sethabits] = useState<Habit[]>([]);
  const [completedHabits, setCompletedHabits] = useState<HabitCompletion[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {

            const habitsChannel = `databases.${DATABASE_ID}.collections.habits.documents`;
            const habitsSubscription = client.subscribe(
              habitsChannel,
              (response: RealtimeResponse) => {
                if (
                  response.events.includes("databases.*.collections.*.documents.*.create") ||
                  response.events.includes("databases.*.collections.*.documents.*.update") ||
                  response.events.includes("databases.*.collections.*.documents.*.delete")
                ) {
                  fetchHabits();
                }
              }
            );
      
            const completionsChannel = `databases.${DATABASE_ID}.collections.${COMPLETIONS_COLLECTION_ID}.documents`;
            const completionsSubscription = client.subscribe(
              completionsChannel,
              (response: RealtimeResponse) => {
                if (
                  response.events.includes("databases.*.collections.*.documents.*.create")
                ) {
                  fetchCompletions();
                }
              }
            );

      fetchHabits();
      fetchCompletions();

     return () => {
      habitsSubscription();
      completionsSubscription();
     };

    }
  }, [user]);

  const fetchHabits = async () => {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        "habits",
        [Query.equal("user_id", [user?.$id ?? ""])]
      );
      sethabits(response.documents as unknown as Habit[]);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const fetchCompletions = async () => {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COMPLETIONS_COLLECTION_ID,
        [Query.equal("user_id", user?.$id ?? "")]
      );

      const completions = response.documents as unknown as HabitCompletion[];
      setCompletedHabits(completions);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  interface StreakData {
    streak: number;
    bestStreak: number;
    total: number;
  }

  const getStreakData = (habitId: string): StreakData => {
    const habitCompletions = completedHabits
      ?.filter((c) => c.habit_id === habitId)
      .sort(
        (a, b) =>
          new Date(a.completed_at).getTime() -
          new Date(b.completed_at).getTime()
      );

    if (!habitCompletions || habitCompletions.length === 0) {
      return { streak: 0, bestStreak: 0, total: 0 };
    }

    let streak = 0;
    let bestStreak = 0;
    let total = habitCompletions.length;

    let lastDate: Date | null = null;
    let currentStreak = 0;

    habitCompletions.forEach((c) => {
      const date = new Date(c.completed_at);

      if (lastDate) {
        const diff =
          (date.getTime() - lastDate.getTime()) / (1000 * 3600 * 24);

        if (diff <= 1.5) {
          currentStreak += 1;
        } else {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
      }

      if (currentStreak > bestStreak) bestStreak = currentStreak;
      streak = currentStreak;
      lastDate = date;
    });

    return { streak, bestStreak, total };
  };

  // ranking

  const rankedHabits = habits
    .map((habit) => {
      const { streak, bestStreak, total } = getStreakData(habit.$id);
      return { habit, streak, bestStreak, total };
    })
    .sort((a, b) => b.bestStreak - a.bestStreak);

    const badgeStyles = [styles.badge1, styles.badge2,  styles.badge3 ]
  return (
    <View style={styles.container}>
      <Text style={styles.title} variant="headlineSmall">Habits Streaks</Text>
   
    {rankedHabits.length > 0 && (
      <View style={styles.rankingContainer}>
        <Text style={styles.rankingTitle}>
          🥇 Top streaks
        </Text>
        {rankedHabits.slice(0,3).map((items,key) => (
          <View key={key} style={styles.rankingRow}>
          <View style={[styles.rankingBadge, badgeStyles[key]]}>
            <Text style={styles.rankingBadgeText}> {key+1}</Text>
          </View>
          <Text style={styles.rankingHabit}> {items.habit.title}</Text>
          <Text style={styles.rankingStreak}> {items.bestStreak}</Text>
          </View>
        ))}
      </View>
    )}
      {habits.length === 0 ? (
        <View>
          <Text>No Habits yet. Add your first Habit</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} style={styles.container}>
        {rankedHabits.map(({ habit, streak, bestStreak, total }, key) => (
          <Card key={key} style={[styles.card, key ===0  && styles.firstCard]} >
            <Card.Content >
              <Text variant="titleMedium" style={styles.habitTitle}>{habit.title}</Text>
              <Text style={styles.habitDescription}>{habit.description}</Text>
              <View style={styles.statsRow}>
                <View style={styles.statBadge}> 
                  <Text style={styles.statBadgeText}>🔥 {streak}</Text>
                  <Text style={styles.statBadgeLabel}>Current</Text>
                </View>
                <View style={styles.statBadgeGold}>
                  <Text style={styles.statBadgeText}>🏆 {bestStreak}</Text>
                  <Text style={styles.statBadgeLabel}>Best</Text>
                </View>
                <View style={styles.statBadgeGreen}>
                  <Text style={styles.statBadgeText}>✅ {total}</Text>
                  <Text style={styles.statBadgeLabel}>Total</Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f8f9fa",
  },
  title: {
    fontWeight: "800",
    marginBottom: 16,
    color: "#1a1a1a",
    fontSize: 28,
  },
  card: {
    marginBottom: 18,
    borderRadius: 18,
    backgroundColor: "#fff",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderColor: "#f0f0f0",
    borderWidth: 1,
    },
  firstCard: {
    borderWidth: 2,
    borderColor: "#7c4dff",
  },
  habitTitle: {
    fontWeight: "700",
    marginBottom: 2,
    fontSize: 18,
    color: "#1a1a1a",
  },
  habitDescription: {
    marginBottom: 8,
    color: "#4a4a4a",
    fontWeight: "500",
    fontSize: 14,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 12,
  },
  statBadge: {
    backgroundColor: "#fff3e0",
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
    minWidth: 60,
    borderRadius: 10,
  },
  statBadgeGold: {
    backgroundColor: "#fffde7",
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
    minWidth: 60,
    borderRadius: 10,
  },
  statBadgeGreen: {
    backgroundColor: "#e8f5e9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
    minWidth: 60,
    borderRadius: 10,
  },

  statBadgeText: {
    fontWeight: "700",
    fontSize: 16,
    color: "#1a1a1a",
  },
  statBadgeLabel: {
    fontSize: 12,
    color: "#666666",
    marginTop: 2,
    fontWeight: "600",
  },

  rankingContainer: {
    marginBottom: 24,
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  rankingTitle: {
    fontWeight: "bold",
    marginBottom: 12,
    fontSize: 18,
    color: "#7c4dff",
    letterSpacing: 0.5,
  },
  rankingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    paddingBottom: 8,
  },
  rankingBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    backgroundColor: "#e0e0e0",
  },
  badge1: {
    backgroundColor: "#ffd700",
  },
  badge2: {
    backgroundColor: "#c0c0c0",
  },
  badge3: {
    backgroundColor: "#cd7f32",
  },
  rankingBadgeText: {
    fontWeight: "bold",
    fontSize: 16,
    color: "#fff",
  },
  rankingHabit: {
    flex: 1,
    fontWeight: "600",
    fontSize: 16,
    color: "#1a1a1a",
  },
  rankingStreak: {
    fontWeight: "700",
    fontSize: 15,
    color: "#7c4dff",
  },
})
