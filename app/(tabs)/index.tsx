import { View, StyleSheet, ScrollView} from "react-native";
import { Link } from "expo-router";
import { Button, Card, Surface, Text } from "react-native-paper";
import { useAuth } from "@/lib/auth-context";
import { client, COMPLETIONS_COLLECTION_ID, DATABASE_ID, databases, HABITS_COLLECTION_ID, RealtimeResponse } from "@/lib/appwrite";
import { Query, ID } from "react-native-appwrite";
import { useEffect, useState, useRef } from "react";
import { Habit, HabitCompletion } from "@/types/database.type";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import CardContent from "react-native-paper/lib/typescript/components/Card/CardContent";
import CardTitle from "react-native-paper/lib/typescript/components/Card/CardTitle";
import { Swipeable } from "react-native-gesture-handler";
export default function Index() {
  const {  signOut, user } = useAuth();

  const [habits, sethabits] = useState<Habit[]>();
  const [completedHabits, setCompletedHabits] = useState<string[]>();

  const swipeableRef = useRef <{ [key:string ] : Swipeable | null} >({})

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
            fetchTodayCompletions();
          }
        }
      );


      fetchHabits();
      fetchTodayCompletions();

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
      console.log(response.documents);
      sethabits(response.documents as unknown as Habit[]);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

   const fetchTodayCompletions = async () => {
    try {
      const  today = new Date();
      today.setHours(0,0,0,0);
      const response = await databases.listDocuments(
        DATABASE_ID,
        COMPLETIONS_COLLECTION_ID,
        [
          Query.equal("user_id", user?.$id ?? "" ), 
          Query.greaterThanEqual("completed_at", today.toISOString()),
        ]  
      );

    const completions = response.documents as HabitCompletion[];
    setCompletedHabits(completions.map((c) => c.habit_id));
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };


  const handleDeleteHabit =  async (id:string) => {
  try {
    await databases.deleteDocument(DATABASE_ID, "habits", id);
  } catch (error) {
    console.error("Error deleting habit:", error);
  }
  }

  const handleCompleteHabit = async (id:string) => {
    if (!user || completedHabits?.includes(id)) return;
    try {
      const currentDate = new Date().toISOString();
      if (!user) {
        throw new Error("User is not authenticated.");
      }
      await databases.createDocument(DATABASE_ID, COMPLETIONS_COLLECTION_ID , ID.unique(), {
        habit_id: id,
        user_id : user.$id,
        completed_at: currentDate,
        created_at: currentDate
      }
    );

    const habit = habits?.find((h) => h.$id === id);
    if(!habit) return;
    await databases.updateDocument(DATABASE_ID, HABITS_COLLECTION_ID, id, {
      streak_count: habit.streak_count + 1,
      last_completed : currentDate,
    });
    } catch (error) {
      console.error("Error completing habit:", error);
    }
  }

  const isHabitCompleted = (habitId:string) => completedHabits?.includes(habitId) ;

const renderRightActions = (habitId: string) => (
  <View style = {styles.swipeActionRight} >
    {
      isHabitCompleted(habitId) ? (
      <Text style={{color: "fff"}}>
        Completed!!
      </Text> ): (
      <MaterialCommunityIcons
     name="check-circle-outline" 
     size={32} 
     color={"#fff"} /> )}
  </View>
)

const renderLeftActions = () => (
  <View  style = {styles.swipeActionLeft}>
    <MaterialCommunityIcons
     name="trash-can-outline" 
     size={32} 
     color={"#fff"} />
  </View>
)

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>Today's Habits</Text>
        <Button mode="text" onPress={signOut} icon="logout" textColor="#22223b">
          Sign Out
        </Button>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>

      {habits?.length === 0 ? (
        <View style={styles.emptyState}>
          {" "}
          <Text style={styles.noHabitsText}>
            {" "}
            No Habits yet. Add your first Habit</Text>
            </View>
      ) : (
        habits?.map((habit, key) => (
          <Swipeable ref = {(ref) => {
            swipeableRef.current[habit.$id] = ref;
          }}
          key  = {key}
          overshootLeft = {false}
          overshootRight = {false}
          renderLeftActions={renderLeftActions}
          renderRightActions  ={() => renderRightActions(habit.$id)} 
          onSwipeableOpen = {(direction) => {
            if(direction == "left"){
              handleDeleteHabit(habit.$id);
            } else if (direction == "right"){
              handleCompleteHabit(habit.$id);
            }

            swipeableRef.current[habit.$id]?.close();
          }}
          
          >
          <Surface style={[styles.card, isHabitCompleted(habit.$id) && styles.cardCompleted]} elevation={0}>
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{habit.title}</Text>
              <Text style={styles.cardDescription}>{habit.description}</Text>

              <View style={styles.cardFooter}>
                <View style={styles.streakBadge}>
                  <MaterialCommunityIcons name="fire" size={18} color={"#ff9800"} />
                  <Text style={styles.streakText}>{habit.streak_count} day streak</Text>
                </View>
                <Text style={styles.frequencyText}>
                  {habit.frequency.charAt(0).toUpperCase() + habit.frequency.slice(1)}
                </Text>
              </View>
            </View>
          </Surface>
          </Swipeable>
        ))
      )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f8f9fa",
  },
  header:{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 24,
  },

  title: {
    fontWeight: "800",
    color: "#1a1a1a",
    fontSize: 28,
    letterSpacing: -0.5,
  },

  noHabitsText: {
    fontSize: 18,
    color: "#1a1a1a",
    textAlign: "center",
    marginTop: 40,
    fontWeight: "600",
  },

  card : {
    marginBottom: 18,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },

  cardCompleted:{
  opacity: 0.6,

  },
  cardContent:{
    padding: 20, 
  },
  cardTitle:{
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
    color: "#1a1a1a",
    letterSpacing: -0.2,
  },

  cardDescription:{
    fontSize: 15,
    marginBottom: 16,
    color: "#4a4a4a",
    fontWeight: "500",
    lineHeight: 20,
  },
  cardFooter:{
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",

  },

  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff8e1",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#ffecb3",
  },

  streakText: {
    fontSize: 14,
    color: "#f57c00",
    fontWeight: "700",
    marginLeft: 6,
  },

  frequencyText: {
    fontSize: 13,
    color: "#7c4dff",
    fontWeight: "700",
    backgroundColor: "#f3f0ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    textAlign: "center",
    borderWidth: 1,
    borderColor: "#e8e0ff",
    overflow: "hidden",
   },
  emptyState:{
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 32,
    marginTop: 40,
    elevation: 2,
  },
  swipeActionRight: {
    justifyContent: "center",
    alignItems: "flex-end",
    flex: 1,
    borderRadius: 18,
    marginBottom: 18,
    marginTop: 2,
    paddingRight: 16,
    backgroundColor: "#4caf50",
  },
  swipeActionLeft:{
    justifyContent: "center",
    alignItems: "flex-start",
    backgroundColor: "#e53935",
    flex: 1,
    borderRadius: 18,
    marginBottom: 18,
    marginTop: 2,
    paddingLeft: 16,
  },
  completedCard: {
    opacity: 0.6,
    backgroundColor: "#e8f5e8",
  }
});