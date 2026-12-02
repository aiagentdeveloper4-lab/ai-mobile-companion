import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform,
  Pressable, SafeAreaView, ScrollView, StyleSheet, Switch, Text,
  TextInput, View,
} from 'react-native';

const STORE_KEY = 'ayla.chat.v1';
const PREF_KEY = 'ayla.preferences.v1';
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8787';
const welcome = {
  id: 'welcome', role: 'assistant',
  text: "Assalam-o-alaikum! Main Ayla hoon, aap ki AI companion. Aaj ka din kaisa raha?",
};

export default function App() {
  const [messages, setMessages] = useState([welcome]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [voice, setVoice] = useState(true);
  const [name, setName] = useState('Ayla');
  const [language, setLanguage] = useState('Roman Urdu');
  const scrollRef = useRef(null);

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(STORE_KEY), AsyncStorage.getItem(PREF_KEY)])
      .then(([saved, prefs]) => {
        if (saved) setMessages(JSON.parse(saved));
        if (prefs) {
          const p = JSON.parse(prefs);
          setName(p.name || 'Ayla'); setVoice(p.voice !== false);
          setLanguage(p.language || 'Roman Urdu');
        }
      }).catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORE_KEY, JSON.stringify(messages)).catch(() => {});
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
  }, [messages]);

  useEffect(() => {
    AsyncStorage.setItem(PREF_KEY, JSON.stringify({ name, voice, language })).catch(() => {});
  }, [name, voice, language]);

  const status = useMemo(() => sending ? 'typing...' : 'AI companion • online', [sending]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || sending) return;
    const userMessage = { id: String(Date.now()), role: 'user', text };
    const next = [...messages, userMessage];
    setMessages(next); setInput(''); setSending(true);
    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-20), companionName: name, language }),
      });
      if (!response.ok) throw new Error(`Server error ${response.status}`);
      const data = await response.json();
      const reply = String(data.reply || '').trim();
      if (!reply) throw new Error('Empty reply');
      setMessages(current => [...current, { id: `${Date.now()}-ai`, role: 'assistant', text: reply }]);
      if (voice) Speech.speak(reply, { language: language === 'English' ? 'en-US' : 'ur-PK', rate: 0.92 });
    } catch (error) {
      setMessages(current => [...current, {
        id: `${Date.now()}-error`, role: 'assistant',
        text: `Main abhi server se connect nahi ho pa rahi. API URL check karein: ${API_URL}`,
        error: true,
      }]);
    } finally { setSending(false); }
  }

  function clearMemory() {
    Alert.alert('Delete conversation?', 'Saved chat history is device se remove ho jayegi.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { await AsyncStorage.removeItem(STORE_KEY); setMessages([welcome]); } },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <View style={styles.avatar}><Text style={styles.avatarText}>A</Text><View style={styles.onlineDot} /></View>
          <View style={styles.headerText}><Text style={styles.name}>{name}</Text><Text style={styles.status}>{status}</Text></View>
          <Pressable style={styles.settingsButton} onPress={() => setSettingsOpen(true)}><Text style={styles.settingsIcon}>⚙</Text></Pressable>
        </View>
        <View style={styles.disclosure}><Text style={styles.disclosureText}>AI companion • Replies may be inaccurate • You control saved memory</Text></View>
        <ScrollView ref={scrollRef} style={styles.chat} contentContainerStyle={styles.chatContent} keyboardShouldPersistTaps="handled">
          <View style={styles.dayPill}><Text style={styles.dayText}>TODAY</Text></View>
          {messages.map(message => (
            <View key={message.id} style={[styles.row, message.role === 'user' && styles.rowUser]}>
              <View style={[styles.bubble, message.role === 'user' ? styles.userBubble : styles.aiBubble, message.error && styles.errorBubble]}>
                <Text style={styles.messageText}>{message.text}</Text>
              </View>
            </View>
          ))}
          {sending && <View style={styles.row}><View style={[styles.bubble, styles.aiBubble, styles.typing]}><ActivityIndicator size="small" color="#FF8FB7" /></View></View>}
        </ScrollView>
        <View style={styles.composer}>
          <TextInput value={input} onChangeText={setInput} placeholder={`Message ${name}...`} placeholderTextColor="#7D758A" style={styles.input} multiline maxLength={1200} onSubmitEditing={sendMessage} blurOnSubmit />
          <Pressable onPress={sendMessage} disabled={!input.trim() || sending} style={({ pressed }) => [styles.send, (!input.trim() || sending) && styles.sendDisabled, pressed && styles.pressed]}><Text style={styles.sendText}>↑</Text></Pressable>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={settingsOpen} animationType="slide" transparent onRequestClose={() => setSettingsOpen(false)}>
        <View style={styles.modalShade}><View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}><Text style={styles.sheetTitle}>Companion settings</Text><Pressable onPress={() => setSettingsOpen(false)}><Text style={styles.close}>Done</Text></Pressable></View>
          <Text style={styles.label}>Companion name</Text><TextInput value={name} onChangeText={setName} style={styles.settingsInput} maxLength={24} />
          <Text style={styles.label}>Conversation language</Text>
          <View style={styles.languageRow}>{['Roman Urdu','Urdu','English'].map(item => <Pressable key={item} onPress={() => setLanguage(item)} style={[styles.languageChip, language === item && styles.languageChipActive]}><Text style={[styles.languageText, language === item && styles.languageTextActive]}>{item}</Text></Pressable>)}</View>
          <View style={styles.settingRow}><View><Text style={styles.settingTitle}>Voice replies</Text><Text style={styles.settingHint}>Read new replies aloud</Text></View><Switch value={voice} onValueChange={setVoice} trackColor={{ true: '#E5538C' }} /></View>
          <Pressable style={styles.clearButton} onPress={clearMemory}><Text style={styles.clearText}>Delete conversation memory</Text></Pressable>
          <Text style={styles.boundary}>This app is an AI experience, not a human relationship or a replacement for real-world support.</Text>
        </View></View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:'#120F1C'},flex:{flex:1},header:{height:78,paddingHorizontal:18,flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#2A2438'},avatar:{width:48,height:48,borderRadius:24,backgroundColor:'#E5538C',alignItems:'center',justifyContent:'center'},avatarText:{color:'#FFF',fontSize:21,fontWeight:'800'},onlineDot:{position:'absolute',right:0,bottom:1,width:12,height:12,borderRadius:6,backgroundColor:'#52D98B',borderWidth:2,borderColor:'#120F1C'},headerText:{flex:1,marginLeft:12},name:{color:'#FFF',fontSize:18,fontWeight:'800'},status:{color:'#9B93A8',fontSize:12,marginTop:3},settingsButton:{width:42,height:42,alignItems:'center',justifyContent:'center'},settingsIcon:{fontSize:22,color:'#C5BDCF'},disclosure:{backgroundColor:'#1B1627',paddingVertical:8,paddingHorizontal:16},disclosureText:{color:'#91899F',fontSize:10,textAlign:'center'},chat:{flex:1},chatContent:{padding:16,paddingBottom:24},dayPill:{alignSelf:'center',backgroundColor:'#241E31',borderRadius:12,paddingHorizontal:12,paddingVertical:5,marginBottom:18},dayText:{color:'#8F879B',fontSize:9,fontWeight:'800',letterSpacing:1.1},row:{flexDirection:'row',marginBottom:12},rowUser:{justifyContent:'flex-end'},bubble:{maxWidth:'82%',borderRadius:20,paddingHorizontal:16,paddingVertical:12},aiBubble:{backgroundColor:'#241E31',borderBottomLeftRadius:6},userBubble:{backgroundColor:'#E5538C',borderBottomRightRadius:6},errorBubble:{borderWidth:1,borderColor:'#D26A6A'},messageText:{color:'#FFF',fontSize:16,lineHeight:23},typing:{width:62,alignItems:'center'},composer:{flexDirection:'row',alignItems:'flex-end',padding:12,borderTopWidth:1,borderTopColor:'#2A2438',backgroundColor:'#15111F'},input:{flex:1,maxHeight:120,minHeight:48,backgroundColor:'#241E31',borderRadius:24,color:'#FFF',fontSize:16,paddingHorizontal:18,paddingTop:13,paddingBottom:12},send:{marginLeft:9,width:48,height:48,borderRadius:24,backgroundColor:'#E5538C',alignItems:'center',justifyContent:'center'},sendDisabled:{backgroundColor:'#41384E'},sendText:{color:'#FFF',fontSize:28,fontWeight:'700',marginTop:-4},pressed:{opacity:.75},modalShade:{flex:1,backgroundColor:'rgba(0,0,0,.55)',justifyContent:'flex-end'},sheet:{backgroundColor:'#1B1627',padding:22,paddingBottom:36,borderTopLeftRadius:28,borderTopRightRadius:28},sheetHandle:{width:42,height:4,borderRadius:2,backgroundColor:'#554C62',alignSelf:'center',marginBottom:20},sheetHead:{flexDirection:'row',alignItems:'center',marginBottom:22},sheetTitle:{flex:1,color:'#FFF',fontSize:22,fontWeight:'800'},close:{color:'#FF8FB7',fontSize:15,fontWeight:'700'},label:{color:'#A9A1B4',fontSize:12,fontWeight:'700',marginBottom:8,marginTop:14},settingsInput:{height:48,borderRadius:14,backgroundColor:'#292235',color:'#FFF',paddingHorizontal:14,fontSize:16},languageRow:{flexDirection:'row',gap:8},languageChip:{paddingHorizontal:13,paddingVertical:10,borderRadius:14,backgroundColor:'#292235'},languageChipActive:{backgroundColor:'#E5538C'},languageText:{color:'#B7AFBF',fontSize:12,fontWeight:'700'},languageTextActive:{color:'#FFF'},settingRow:{marginTop:24,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},settingTitle:{color:'#FFF',fontSize:16,fontWeight:'700'},settingHint:{color:'#8F879B',fontSize:12,marginTop:3},clearButton:{marginTop:26,borderWidth:1,borderColor:'#704052',borderRadius:14,padding:14,alignItems:'center'},clearText:{color:'#FF8FB7',fontWeight:'700'},boundary:{color:'#797182',fontSize:11,lineHeight:16,textAlign:'center',marginTop:22},
});
