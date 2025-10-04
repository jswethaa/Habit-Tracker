import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { router, useRouter } from "expo-router";
import { KeyboardAvoidingView, Platform, View, StyleSheet} from "react-native";
import { Text, TextInput, Button, useTheme } from "react-native-paper";

export default function AuthScreen() {
    const[isSignup, setIsSignup] = useState<boolean>(false);
    const[email, setEmail] = useState<string>("");
    const[password, setPassword] = useState<string>("");
    const[error, setError] = useState<string | null>(" ");
    const theme = useTheme();   
    const router = useRouter();
    const { signUp, signIn } = useAuth();

    const handleAuth = async () => {
        if(!email || !password) {
            setError("Email and password are required");
            return;
        }
        
        if(password.length < 6) {
            setError("Password must be at least 6 characters");
            return;
        }

        setError(null);

        if (isSignup) {
          const error =  await signUp(email, password)
          if(error) {
            setError(error);
            return
          } 
        }  else{
             const error =  await signIn(email, password);
             if(error) {
            setError(error);
            return
          } 

          router.replace("/");
        }

        
    }

    const handleswitch = () => {
        setIsSignup((prev) => !prev);
    }

    return <KeyboardAvoidingView behavior={Platform.OS==="android" ? "height" : "padding"} style={styles.container}>

    <View style = {styles.content}>
        <Text style= {styles.title} variant="headlineLarge"> 
            {" "}
            {isSignup ? "Create Account" : "Welcome Back"}</Text>

        <TextInput label="Email"
         autoCapitalize="none"
         keyboardType="email-address"
         placeholder="example@gmail.com"
         mode = "outlined"
         style = {styles.input} 
         onChangeText={setEmail}
         />

         <TextInput label="Password"
         autoCapitalize="none"
         keyboardType="email-address"
         mode = "outlined"
         secureTextEntry
         style = {styles.input} 
         onChangeText={setPassword}

         />

         {error && (
            <Text style={{ color: theme.colors.error }}>{error}</Text>
         )}

         <Button mode = "contained"  style= {styles.button} onPress={handleAuth}>{isSignup ? "Sign Up" : "Sign In"}</Button>

         <Button mode = "text" onPress={handleswitch} style= {styles.switchModeButton} > {isSignup ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}</Button>
    </View>
    </KeyboardAvoidingView>
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f5f5f5",
    },
    content: {
        flex: 1,
        padding: 16,
        justifyContent: "center",
    },
    title: {
        textAlign: "center",
        marginBottom: 24,

    },
    input: {
        marginBottom: 16,
    },
    button: {
        marginTop: 8,    
    },
    switchModeButton :{
        marginTop: 16,
    }
});