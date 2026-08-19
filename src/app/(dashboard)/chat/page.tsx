"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Send, Paperclip } from "lucide-react"
import { getMessages, createMessage, getProjects, getClients, getTeamMembers } from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import type { Message, TeamMember, Project, Client } from "@/types"

export default function ChatPage() {
  const { addToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [messages, setMessages] = useState<Message[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
  const [messageInput, setMessageInput] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [messagesData, teamData, projectsData, clientsData] = await Promise.all([
        getMessages(),
        getTeamMembers(),
        getProjects(),
        getClients(),
      ])
      setMessages(messagesData)
      setTeamMembers(teamData)
      setProjects(projectsData)
      setClients(clientsData)
      if (projectsData.length > 0) {
        setSelectedConversation(projectsData[0].id)
      }
    } catch (error) {
      console.error("Error loading data:", error)
      addToast({ type: "error", title: "Failed to load chat data" })
    } finally {
      setLoading(false)
    }
  }

  const conversations = [
    ...projects.map((p) => ({ id: p.id, name: p.name, type: "project", unread: 0 })),
    ...clients.map((c) => ({ id: c.id, name: c.name, type: "client", unread: 0 })),
  ]

  const filteredMessages = messages.filter((m) => {
    if (!selectedConversation) return false
    return m.projectId === selectedConversation || m.clientId === selectedConversation
  })

  async function handleSendMessage() {
    if (!messageInput.trim() || !selectedConversation) return

    try {
      const newMessage = await createMessage({
        content: messageInput.trim(),
        projectId: selectedConversation.startsWith("prj") ? selectedConversation : undefined,
        clientId: selectedConversation.startsWith("cl") ? selectedConversation : undefined,
        senderId: teamMembers.length > 0 ? teamMembers[0].id : undefined,
      })
      setMessages((prev) => [...prev, { ...newMessage, sender: teamMembers[0] }])
      setMessageInput("")
      addToast({ type: "success", title: "Message sent" })
    } catch (error) {
      console.error("Error sending message:", error)
      addToast({ type: "error", title: "Failed to send message" })
    }
  }

  if (loading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Chat</h1>
          <p className="text-muted-foreground mt-1">Communicate with your team and clients</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-200px)]">
          <Card className="lg:col-span-1">
            <CardContent className="p-4 space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </CardContent>
          </Card>
          <Card className="lg:col-span-3">
            <CardContent className="p-4 space-y-3">
              {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Chat</h1>
        <p className="text-muted-foreground mt-1">
          Communicate with your team and clients
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[calc(100vh-200px)]">
        {/* Conversations List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-sm">Conversations</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[400px]">
              {conversations.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  No conversations yet
                </div>
              ) : (
                <div className="space-y-1 p-2">
                  {conversations.map((conv) => (
                    <div
                      key={conv.id}
                      onClick={() => setSelectedConversation(conv.id)}
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${
                        selectedConversation === conv.id
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-muted"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-medium text-sm">{conv.name}</div>
                        {conv.unread > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {conv.unread}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs opacity-70 capitalize">{conv.type}</div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Chat Area */}
        <Card className="lg:col-span-3 flex flex-col">
          <CardHeader>
            <CardTitle className="text-sm">
              {conversations.find((c) => c.id === selectedConversation)?.name || "Select a conversation"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col">
            <ScrollArea className="flex-1 mb-4" ref={scrollRef}>
              {filteredMessages.length === 0 ? (
                <div className="text-center py-12 text-sm text-muted-foreground">
                  No messages in this conversation yet
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredMessages.map((msg) => {
                    const sender = (msg as any).sender || teamMembers.find((m) => m.id === msg.senderId)
                    return (
                      <div key={msg.id} className="flex gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback>
                            {sender?.firstName?.[0]}{sender?.lastName?.[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">
                              {sender?.firstName} {sender?.lastName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {new Date(msg.createdAt).toLocaleTimeString()}
                            </span>
                          </div>
                          <div className="mt-1 text-sm">{msg.content}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </ScrollArea>

            <div className="flex gap-2">
              <Button variant="outline" size="icon">
                <Paperclip className="h-4 w-4" />
              </Button>
              <Input
                placeholder="Type a message..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && messageInput) {
                    handleSendMessage()
                  }
                }}
              />
              <Button size="icon" onClick={handleSendMessage}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
