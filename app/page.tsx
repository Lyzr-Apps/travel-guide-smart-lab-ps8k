'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import { FiCompass, FiMapPin, FiSend, FiUser, FiRefreshCw, FiDownload, FiChevronDown, FiChevronUp, FiClock, FiUsers, FiDollarSign, FiHeart, FiStar, FiMap, FiNavigation, FiSun, FiGlobe, FiBookOpen, FiTruck, FiHome, FiInfo, FiAlertCircle, FiCheck, FiLoader } from 'react-icons/fi'

// ==================== CONSTANTS ====================
const CONVERSATION_AGENT_ID = '69996845a4f57aa46126cce6'
const QUOTATION_MANAGER_ID = '69996844a4f57aa46126cce4'

const THEME_VARS = {
  '--background': '160 35% 96%',
  '--foreground': '160 35% 8%',
  '--card': '160 30% 99%',
  '--card-foreground': '160 35% 8%',
  '--primary': '160 85% 35%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '160 30% 93%',
  '--secondary-foreground': '160 35% 8%',
  '--accent': '45 95% 50%',
  '--accent-foreground': '160 35% 8%',
  '--muted': '160 25% 90%',
  '--muted-foreground': '160 25% 40%',
  '--border': '160 28% 88%',
  '--input': '160 25% 85%',
  '--ring': '160 85% 35%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '0 0% 100%',
  '--radius': '0.875rem',
} as React.CSSProperties

// ==================== INTERFACES ====================
interface CollectedData {
  destination?: string
  travel_type?: string
  budget?: string
  duration?: string
  party_size?: string
  interests?: string
  accessibility_needs?: string
}

interface ConversationResponse {
  message: string
  collected_data: CollectedData
  is_complete: boolean
  next_question: string
  quick_replies: string[]
}

interface PlaceInfo {
  name: string
  description: string
  entry_fee: string
  tips: string
}

interface TransportOption {
  mode: string
  details: string
  estimated_cost: string
}

interface FoodItem {
  dish_name: string
  description: string
  cuisine_type: string
  restaurant_suggestion: string
  price_range: string
}

interface HotelRecommendation {
  name: string
  star_rating: string
  price_tier: string
  price_per_night: string
  amenities: string
  accessibility_features: string
  location_highlights: string
  booking_suggestion: string
}

interface QuotationData {
  executive_summary: string
  destination_overview: string
  climate_and_timing: string
  cultural_highlights: string
  must_visit_places: PlaceInfo[]
  transport_options: TransportOption[]
  local_transport: TransportOption[]
  must_try_foods: FoodItem[]
  hotel_recommendations: HotelRecommendation[]
  booking_tips: string
  additional_recommendations: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'agent' | 'system'
  content: string
  quick_replies?: string[]
  collected_data?: CollectedData
  is_complete?: boolean
  quotation?: QuotationData
  pdfUrl?: string
  timestamp: number
}

// ==================== SAMPLE DATA ====================
const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'agent',
    content: 'Welcome to TravelGenie! I am your AI travel planning assistant. Let me help you plan the perfect trip. Where would you like to travel to?',
    quick_replies: ['Paris, France', 'Tokyo, Japan', 'Bali, Indonesia', 'New York, USA'],
    timestamp: 1,
  },
  {
    id: 'sample-2',
    role: 'user',
    content: 'I would like to visit Kyoto, Japan',
    timestamp: 2,
  },
  {
    id: 'sample-3',
    role: 'agent',
    content: 'Kyoto is a wonderful choice -- rich in history and culture. What type of travel are you planning?',
    quick_replies: ['Leisure', 'Business', 'Adventure', 'Cultural', 'Romantic Getaway'],
    timestamp: 3,
  },
  {
    id: 'sample-4',
    role: 'user',
    content: 'Cultural',
    timestamp: 4,
  },
  {
    id: 'sample-5',
    role: 'agent',
    content: 'A cultural trip to Kyoto sounds amazing! What is your approximate budget for this trip?',
    quick_replies: ['Budget ($500-1000)', 'Mid-range ($1000-3000)', 'Premium ($3000-5000)', 'Luxury ($5000+)'],
    timestamp: 5,
  },
]

const SAMPLE_COLLECTED_DATA: CollectedData = {
  destination: 'Kyoto, Japan',
  travel_type: 'Cultural',
  budget: 'Mid-range ($1000-3000)',
  duration: '7 days',
  party_size: '2 adults',
  interests: 'Temples, Tea Ceremonies, Traditional Arts',
  accessibility_needs: 'None',
}

const SAMPLE_QUOTATION: QuotationData = {
  executive_summary: 'A 7-day cultural immersion in Kyoto, Japan for 2 travelers. This mid-range itinerary covers ancient temples, traditional tea ceremonies, local cuisine, and comfortable accommodations within your $1000-3000 budget.',
  destination_overview: 'Kyoto served as Japan\'s capital for over a millennium and remains the country\'s cultural heart. Home to 17 UNESCO World Heritage sites, over 2,000 temples and shrines, and centuries-old traditions, Kyoto offers an unparalleled window into Japanese heritage and aesthetic sensibility.',
  climate_and_timing: 'Best visited during spring (March-May) for cherry blossoms or autumn (October-November) for vibrant fall foliage. Summer (June-August) brings warm, humid weather and the famous Gion Matsuri festival. Winters are mild with fewer tourists and occasional snowfall creating magical temple scenes.',
  cultural_highlights: 'Kyoto is renowned for its geisha culture in Gion district, traditional tea ceremony (chado), ikebana flower arranging, and Noh theater performances. The city preserves Japan\'s finest examples of Buddhist temple architecture, Zen gardens, and traditional machiya townhouses.',
  must_visit_places: [
    { name: 'Fushimi Inari Shrine', description: 'Iconic shrine with thousands of vermillion torii gates winding through the forested hillside of Mount Inari.', entry_fee: 'Free', tips: 'Visit early morning (before 7 AM) to avoid crowds. The full hike takes 2-3 hours.' },
    { name: 'Kinkaku-ji (Golden Pavilion)', description: 'Stunning Zen Buddhist temple covered in gold leaf, reflected beautifully in the surrounding mirror pond.', entry_fee: '400 yen (~$3)', tips: 'Morning light provides the best photos. Allow 1 hour for the garden walk.' },
    { name: 'Arashiyama Bamboo Grove', description: 'Enchanting pathway through towering bamboo stalks creating a natural cathedral effect.', entry_fee: 'Free', tips: 'Visit at dawn for the most serene experience. Combine with nearby Tenryu-ji Temple.' },
    { name: 'Kiyomizu-dera Temple', description: 'Historic wooden temple perched on a hillside offering panoramic views of Kyoto. Famous for its wooden stage jutting out from the main hall.', entry_fee: '400 yen (~$3)', tips: 'The Higashiyama district around the temple has excellent souvenir shops and teahouses.' },
  ],
  transport_options: [
    { mode: 'International Flight', details: 'Fly into Kansai International Airport (KIX). Direct flights available from major hubs. Haruka Express train connects KIX to Kyoto Station in 75 minutes.', estimated_cost: '$600-1200 round trip' },
    { mode: 'Shinkansen (Bullet Train)', details: 'If arriving via Tokyo, the Tokaido Shinkansen reaches Kyoto in 2 hours 15 minutes.', estimated_cost: '$120 one-way' },
  ],
  local_transport: [
    { mode: 'Kyoto Bus Pass', details: 'Unlimited rides on city buses. Covers most major tourist attractions within the city.', estimated_cost: '700 yen/day (~$5)' },
    { mode: 'Bicycle Rental', details: 'Kyoto is very bicycle-friendly with flat terrain in the city center. Many rental shops near Kyoto Station.', estimated_cost: '1000 yen/day (~$7)' },
    { mode: 'Subway', details: 'Two subway lines cover the city. Useful for north-south travel along the Karasuma Line.', estimated_cost: '210-350 yen per ride' },
  ],
  must_try_foods: [
    { dish_name: 'Kaiseki Ryori', description: 'Traditional multi-course Japanese dinner emphasizing seasonal ingredients, artistic presentation, and balanced flavors.', cuisine_type: 'Traditional Japanese', restaurant_suggestion: 'Kikunoi Honten (Michelin 3-star)', price_range: '$50-150 per person' },
    { dish_name: 'Matcha Parfait', description: 'Layered dessert featuring Kyoto\'s famous matcha green tea ice cream, mochi, red bean paste, and whipped cream.', cuisine_type: 'Japanese Dessert', restaurant_suggestion: 'Tsujiri Tea House in Uji', price_range: '$8-15' },
    { dish_name: 'Yudofu (Hot Tofu)', description: 'Simple but elegant simmered tofu dish, a Kyoto specialty originating from Buddhist temple cuisine.', cuisine_type: 'Buddhist Vegetarian', restaurant_suggestion: 'Nanzenji Junsei near Nanzen-ji Temple', price_range: '$15-30' },
    { dish_name: 'Kyoto-style Ramen', description: 'Rich chicken broth (tori paitan) ramen unique to the Kyoto region, creamy and flavorful.', cuisine_type: 'Japanese Noodles', restaurant_suggestion: 'Menya Inoichi near Kyoto Station', price_range: '$8-12' },
  ],
  hotel_recommendations: [
    { name: 'Hotel Kanra Kyoto', star_rating: '4 stars', price_tier: 'Mid-range', price_per_night: '$150-220', amenities: 'Modern Japanese-style rooms, onsen bath, restaurant, free WiFi, concierge', accessibility_features: 'Elevator access, accessible rooms available on request', location_highlights: 'Walking distance to Gojo Station, near Nishiki Market and Gion', booking_suggestion: 'Book 2-3 months in advance, especially during cherry blossom season' },
    { name: 'Piece Hostel Sanjo', star_rating: '3 stars', price_tier: 'Budget-friendly', price_per_night: '$40-70', amenities: 'Modern design, shared kitchen, lounge area, laundry, free WiFi', accessibility_features: 'Ground floor rooms available', location_highlights: 'Central location near Sanjo Station and Pontocho dining alley', booking_suggestion: 'Great value option. Book early for private rooms.' },
    { name: 'Kyoto Granbell Hotel', star_rating: '4 stars', price_tier: 'Mid-range', price_per_night: '$120-180', amenities: 'Rooftop terrace, restaurant, modern rooms with Japanese accents, free WiFi', accessibility_features: 'Barrier-free rooms, elevator, wheelchair accessible common areas', location_highlights: 'Gion district, walking distance to Yasaka Shrine and Maruyama Park', booking_suggestion: 'Request a room with city view for the best experience' },
  ],
  booking_tips: 'Book accommodations and major experiences at least 2-3 months in advance, especially during cherry blossom (late March to mid-April) and fall foliage (November) seasons. Consider purchasing a Japan Rail Pass if combining with other cities. Many temples close by 5 PM, so plan morning visits. Learn basic Japanese greetings -- locals appreciate the effort.',
  additional_recommendations: 'Consider a day trip to Nara (45 minutes by train) to see the friendly deer and the Great Buddha at Todai-ji. If time permits, visit the Philosopher\'s Path during cherry blossom season for an unforgettable walk. Book a traditional ryokan stay for at least one night to experience Japanese hospitality (omotenashi) first-hand. Download the Kyoto City Bus app for real-time bus tracking.',
}

// ==================== PARSERS ====================
function parseConversationResponse(result: AIAgentResponse): ConversationResponse | null {
  if (!result.success) return null
  const data = result?.response?.result
  if (!data) return null
  return {
    message: data.message || '',
    collected_data: data.collected_data || {},
    is_complete: data.is_complete === true,
    next_question: data.next_question || '',
    quick_replies: Array.isArray(data.quick_replies) ? data.quick_replies : [],
  }
}

function parseQuotationResponse(result: AIAgentResponse): QuotationData | null {
  if (!result.success) return null
  const data = result?.response?.result
  if (!data) return null
  return {
    executive_summary: data.executive_summary || '',
    destination_overview: data.destination_overview || '',
    climate_and_timing: data.climate_and_timing || '',
    cultural_highlights: data.cultural_highlights || '',
    must_visit_places: Array.isArray(data.must_visit_places) ? data.must_visit_places : [],
    transport_options: Array.isArray(data.transport_options) ? data.transport_options : [],
    local_transport: Array.isArray(data.local_transport) ? data.local_transport : [],
    must_try_foods: Array.isArray(data.must_try_foods) ? data.must_try_foods : [],
    hotel_recommendations: Array.isArray(data.hotel_recommendations) ? data.hotel_recommendations : [],
    booking_tips: data.booking_tips || '',
    additional_recommendations: data.additional_recommendations || '',
  }
}

// ==================== UUID GENERATOR ====================
function generateId(): string {
  return 'msg-' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

// ==================== MARKDOWN RENDERER ====================
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ==================== ERROR BOUNDARY ====================
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ==================== SUB-COMPONENTS ====================

function GlassCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-[0.875rem] border border-white/20 bg-white/75 backdrop-blur-[16px] shadow-lg", className)}>
      {children}
    </div>
  )
}

function AgentAvatar() {
  return (
    <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'hsl(160 85% 35%)' }}>
      <FiCompass className="w-4 h-4 text-white" />
    </div>
  )
}

function UserAvatar() {
  return (
    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
      <FiUser className="w-4 h-4 text-muted-foreground" />
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 px-4">
      <AgentAvatar />
      <GlassCard className="px-4 py-3 max-w-[80%]">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'hsl(160 85% 35%)', animationDelay: '0ms' }} />
          <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'hsl(160 85% 35%)', animationDelay: '150ms' }} />
          <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'hsl(160 85% 35%)', animationDelay: '300ms' }} />
        </div>
      </GlassCard>
    </div>
  )
}

function QuickReplyChips({ replies, onSelect, disabled }: { replies: string[]; onSelect: (reply: string) => void; disabled: boolean }) {
  if (!Array.isArray(replies) || replies.length === 0) return null
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {replies.map((reply, idx) => (
        <button
          key={idx}
          onClick={() => onSelect(reply)}
          disabled={disabled}
          className={cn("px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 border", disabled ? "opacity-50 cursor-not-allowed border-border bg-muted text-muted-foreground" : "border-border bg-secondary text-foreground hover:shadow-md cursor-pointer hover:border-primary/40")}
          style={!disabled ? { borderColor: 'hsl(160 28% 88%)' } : undefined}
        >
          {reply}
        </button>
      ))}
    </div>
  )
}

function TravelSummaryCard({ data }: { data: CollectedData }) {
  const fields = [
    { icon: FiMapPin, label: 'Destination', value: data?.destination },
    { icon: FiGlobe, label: 'Travel Type', value: data?.travel_type },
    { icon: FiDollarSign, label: 'Budget', value: data?.budget },
    { icon: FiClock, label: 'Duration', value: data?.duration },
    { icon: FiUsers, label: 'Party Size', value: data?.party_size },
    { icon: FiHeart, label: 'Interests', value: data?.interests },
    { icon: FiInfo, label: 'Accessibility', value: data?.accessibility_needs },
  ]

  return (
    <GlassCard className="p-5 mx-4 my-3">
      <div className="flex items-center gap-2 mb-4">
        <FiCheck className="w-5 h-5" style={{ color: 'hsl(160 85% 35%)' }} />
        <h3 className="font-semibold text-base text-foreground">Travel Details Summary</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {fields.map((field, idx) => {
          const Icon = field.icon
          const val = field.value
          if (!val) return null
          return (
            <div key={idx} className="flex items-start gap-2.5 p-2 rounded-lg bg-secondary/50">
              <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'hsl(160 85% 35%)' }} />
              <div>
                <p className="text-xs font-medium text-muted-foreground">{field.label}</p>
                <p className="text-sm text-foreground">{val}</p>
              </div>
            </div>
          )
        })}
      </div>
    </GlassCard>
  )
}

function QuotationLoadingSkeleton() {
  return (
    <div className="mx-4 my-3 space-y-4">
      <GlassCard className="p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="animate-spin">
            <FiLoader className="w-5 h-5" style={{ color: 'hsl(160 85% 35%)' }} />
          </div>
          <p className="font-medium text-foreground">Crafting your travel plan...</p>
        </div>
        <p className="text-sm text-muted-foreground mb-4">Our AI agents are researching destinations, transport options, local cuisine, and hotels for you.</p>
        <div className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
          <div className="grid grid-cols-2 gap-3 mt-4">
            <Skeleton className="h-24 w-full rounded-[0.875rem]" />
            <Skeleton className="h-24 w-full rounded-[0.875rem]" />
          </div>
          <Skeleton className="h-4 w-3/4 mt-3" />
          <Skeleton className="h-4 w-full" />
          <div className="grid grid-cols-3 gap-3 mt-4">
            <Skeleton className="h-20 w-full rounded-[0.875rem]" />
            <Skeleton className="h-20 w-full rounded-[0.875rem]" />
            <Skeleton className="h-20 w-full rounded-[0.875rem]" />
          </div>
        </div>
      </GlassCard>
    </div>
  )
}

function CollapsibleSection({ title, icon, children, defaultOpen }: { title: string; icon: React.ReactNode; children: React.ReactNode; defaultOpen?: boolean }) {
  const [isOpen, setIsOpen] = useState(defaultOpen ?? false)
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <button className="w-full flex items-center justify-between p-4 rounded-[0.875rem] bg-secondary/50 hover:bg-secondary/70 transition-colors duration-200 cursor-pointer">
          <div className="flex items-center gap-2.5">
            {icon}
            <span className="font-medium text-sm text-foreground">{title}</span>
          </div>
          {isOpen ? <FiChevronUp className="w-4 h-4 text-muted-foreground" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground" />}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="pt-3 pb-1 px-1">
          {children}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function QuotationDisplay({ quotation, pdfUrl }: { quotation: QuotationData; pdfUrl?: string }) {
  const places = Array.isArray(quotation?.must_visit_places) ? quotation.must_visit_places : []
  const transportOpts = Array.isArray(quotation?.transport_options) ? quotation.transport_options : []
  const localTransport = Array.isArray(quotation?.local_transport) ? quotation.local_transport : []
  const foods = Array.isArray(quotation?.must_try_foods) ? quotation.must_try_foods : []
  const hotels = Array.isArray(quotation?.hotel_recommendations) ? quotation.hotel_recommendations : []

  return (
    <div className="mx-4 my-3 space-y-3">
      {/* Executive Summary */}
      {quotation?.executive_summary && (
        <GlassCard className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <FiBookOpen className="w-5 h-5" style={{ color: 'hsl(160 85% 35%)' }} />
            <h3 className="font-semibold text-base text-foreground">Executive Summary</h3>
          </div>
          <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(quotation.executive_summary)}</div>
        </GlassCard>
      )}

      {/* Destination Overview */}
      {quotation?.destination_overview && (
        <CollapsibleSection title="Destination Overview" icon={<FiMap className="w-4 h-4" style={{ color: 'hsl(160 85% 35%)' }} />} defaultOpen>
          <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(quotation.destination_overview)}</div>
        </CollapsibleSection>
      )}

      {/* Climate & Timing */}
      {quotation?.climate_and_timing && (
        <CollapsibleSection title="Climate & Best Time to Visit" icon={<FiSun className="w-4 h-4" style={{ color: 'hsl(45 95% 50%)' }} />}>
          <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(quotation.climate_and_timing)}</div>
        </CollapsibleSection>
      )}

      {/* Cultural Highlights */}
      {quotation?.cultural_highlights && (
        <CollapsibleSection title="Cultural Highlights" icon={<FiGlobe className="w-4 h-4" style={{ color: 'hsl(160 85% 35%)' }} />}>
          <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(quotation.cultural_highlights)}</div>
        </CollapsibleSection>
      )}

      {/* Must-Visit Places */}
      {places.length > 0 && (
        <CollapsibleSection title={`Must-Visit Places (${places.length})`} icon={<FiMapPin className="w-4 h-4" style={{ color: 'hsl(0 84% 60%)' }} />} defaultOpen>
          <div className="space-y-3">
            {places.map((place, idx) => (
              <Card key={idx} className="border-border/50 bg-white/50">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h4 className="font-semibold text-sm text-foreground">{idx + 1}. {place?.name ?? 'Unknown'}</h4>
                    {place?.entry_fee && (
                      <Badge variant="secondary" className="text-xs flex-shrink-0">{place.entry_fee}</Badge>
                    )}
                  </div>
                  {place?.description && <p className="text-sm text-foreground/80 mb-2">{place.description}</p>}
                  {place?.tips && (
                    <div className="flex items-start gap-1.5 p-2 rounded-lg bg-secondary/50 mt-2">
                      <FiInfo className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">{place.tips}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </CollapsibleSection>
      )}

      {/* Transport Options */}
      {transportOpts.length > 0 && (
        <CollapsibleSection title={`Getting There (${transportOpts.length})`} icon={<FiNavigation className="w-4 h-4" style={{ color: 'hsl(160 85% 35%)' }} />}>
          <div className="space-y-2">
            {transportOpts.map((opt, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-white/50 border border-border/30">
                <FiTruck className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: 'hsl(160 85% 35%)' }} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-medium text-sm text-foreground">{opt?.mode ?? 'Transport'}</span>
                    {opt?.estimated_cost && <Badge variant="outline" className="text-xs flex-shrink-0">{opt.estimated_cost}</Badge>}
                  </div>
                  {opt?.details && <p className="text-xs text-muted-foreground">{opt.details}</p>}
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}

      {/* Local Transport */}
      {localTransport.length > 0 && (
        <CollapsibleSection title={`Local Transport (${localTransport.length})`} icon={<FiTruck className="w-4 h-4" style={{ color: 'hsl(160 85% 35%)' }} />}>
          <div className="space-y-2">
            {localTransport.map((opt, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-white/50 border border-border/30">
                <FiNavigation className="w-4 h-4 mt-0.5 flex-shrink-0 text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-medium text-sm text-foreground">{opt?.mode ?? 'Transport'}</span>
                    {opt?.estimated_cost && <Badge variant="outline" className="text-xs flex-shrink-0">{opt.estimated_cost}</Badge>}
                  </div>
                  {opt?.details && <p className="text-xs text-muted-foreground">{opt.details}</p>}
                </div>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}

      {/* Must-Try Foods */}
      {foods.length > 0 && (
        <CollapsibleSection title={`Must-Try Foods (${foods.length})`} icon={<FiStar className="w-4 h-4" style={{ color: 'hsl(45 95% 50%)' }} />} defaultOpen>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {foods.map((food, idx) => (
              <Card key={idx} className="border-border/50 bg-white/50">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h4 className="font-semibold text-sm text-foreground">{food?.dish_name ?? 'Dish'}</h4>
                    {food?.price_range && <Badge variant="secondary" className="text-xs flex-shrink-0">{food.price_range}</Badge>}
                  </div>
                  {food?.cuisine_type && (
                    <Badge variant="outline" className="text-xs mb-2">{food.cuisine_type}</Badge>
                  )}
                  {food?.description && <p className="text-xs text-foreground/80 mt-1.5 mb-2">{food.description}</p>}
                  {food?.restaurant_suggestion && (
                    <div className="flex items-center gap-1.5 mt-2">
                      <FiMapPin className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                      <p className="text-xs text-muted-foreground">{food.restaurant_suggestion}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </CollapsibleSection>
      )}

      {/* Hotel Recommendations */}
      {hotels.length > 0 && (
        <CollapsibleSection title={`Hotel Recommendations (${hotels.length})`} icon={<FiHome className="w-4 h-4" style={{ color: 'hsl(160 85% 35%)' }} />} defaultOpen>
          <div className="space-y-3">
            {hotels.map((hotel, idx) => (
              <Card key={idx} className="border-border/50 bg-white/50">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="font-semibold text-sm text-foreground">{hotel?.name ?? 'Hotel'}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        {hotel?.star_rating && <Badge variant="default" className="text-xs">{hotel.star_rating}</Badge>}
                        {hotel?.price_tier && <Badge variant="secondary" className="text-xs">{hotel.price_tier}</Badge>}
                      </div>
                    </div>
                    {hotel?.price_per_night && (
                      <div className="text-right flex-shrink-0">
                        <p className="text-xs text-muted-foreground">per night</p>
                        <p className="font-semibold text-sm" style={{ color: 'hsl(160 85% 35%)' }}>{hotel.price_per_night}</p>
                      </div>
                    )}
                  </div>
                  {hotel?.amenities && (
                    <div className="mb-2">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Amenities</p>
                      <p className="text-xs text-foreground/80">{hotel.amenities}</p>
                    </div>
                  )}
                  {hotel?.accessibility_features && (
                    <div className="mb-2">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Accessibility</p>
                      <p className="text-xs text-foreground/80">{hotel.accessibility_features}</p>
                    </div>
                  )}
                  {hotel?.location_highlights && (
                    <div className="flex items-start gap-1.5 mb-2">
                      <FiMapPin className="w-3 h-3 mt-0.5 flex-shrink-0 text-muted-foreground" />
                      <p className="text-xs text-foreground/80">{hotel.location_highlights}</p>
                    </div>
                  )}
                  {hotel?.booking_suggestion && (
                    <div className="flex items-start gap-1.5 p-2 rounded-lg bg-secondary/50 mt-2">
                      <FiInfo className="w-3 h-3 mt-0.5 flex-shrink-0 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">{hotel.booking_suggestion}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </CollapsibleSection>
      )}

      {/* Booking Tips */}
      {quotation?.booking_tips && (
        <CollapsibleSection title="Booking Tips" icon={<FiBookOpen className="w-4 h-4" style={{ color: 'hsl(160 85% 35%)' }} />}>
          <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(quotation.booking_tips)}</div>
        </CollapsibleSection>
      )}

      {/* Additional Recommendations */}
      {quotation?.additional_recommendations && (
        <CollapsibleSection title="Additional Recommendations" icon={<FiStar className="w-4 h-4" style={{ color: 'hsl(45 95% 50%)' }} />}>
          <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(quotation.additional_recommendations)}</div>
        </CollapsibleSection>
      )}

      {/* Action Bar */}
      <div className="flex items-center gap-3 pt-2">
        {pdfUrl && (
          <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[0.875rem] text-sm font-medium text-white transition-all duration-200 hover:opacity-90 hover:shadow-lg" style={{ background: 'hsl(160 85% 35%)' }}>
            <FiDownload className="w-4 h-4" />
            Download PDF
          </a>
        )}
      </div>
    </div>
  )
}

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: CONVERSATION_AGENT_ID, name: 'Travel Conversation Agent', purpose: 'Collects travel preferences' },
    { id: QUOTATION_MANAGER_ID, name: 'Travel Quotation Manager', purpose: 'Generates comprehensive quotation' },
  ]
  return (
    <GlassCard className="p-4">
      <p className="text-xs font-medium text-muted-foreground mb-3">Powered by AI Agents</p>
      <div className="space-y-2">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2.5">
            <div className={cn("w-2 h-2 rounded-full flex-shrink-0", activeAgentId === agent.id ? "animate-pulse" : "")} style={{ background: activeAgentId === agent.id ? 'hsl(160 85% 35%)' : 'hsl(160 25% 85%)' }} />
            <div className="min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{agent.name}</p>
              <p className="text-xs text-muted-foreground truncate">{agent.purpose}</p>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  )
}

// ==================== MAIN PAGE COMPONENT ====================
export default function Page() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isGeneratingQuotation, setIsGeneratingQuotation] = useState(false)
  const [collectedData, setCollectedData] = useState<CollectedData>({})
  const [isComplete, setIsComplete] = useState(false)
  const [quotationGenerated, setQuotationGenerated] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [sessionId, setSessionId] = useState<string>('')
  const [hasInitialized, setHasInitialized] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Generate session ID on mount
  useEffect(() => {
    setSessionId('session-' + Math.random().toString(36).substring(2, 15))
  }, [])

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading, isGeneratingQuotation])

  // Focus input
  useEffect(() => {
    if (inputRef.current && !isLoading && !isGeneratingQuotation) {
      inputRef.current.focus()
    }
  }, [isLoading, isGeneratingQuotation])

  // Auto-initialize conversation (only in non-sample mode)
  useEffect(() => {
    if (!showSampleData && !hasInitialized && sessionId) {
      setHasInitialized(true)
      handleInitialGreeting()
    }
  }, [showSampleData, hasInitialized, sessionId])

  const handleInitialGreeting = async () => {
    setIsLoading(true)
    setActiveAgentId(CONVERSATION_AGENT_ID)
    setError(null)

    try {
      const result = await callAIAgent('Hello, I would like to plan a trip!', CONVERSATION_AGENT_ID, { session_id: sessionId })
      const parsed = parseConversationResponse(result)
      if (parsed) {
        const agentMsg: ChatMessage = {
          id: generateId(),
          role: 'agent',
          content: parsed.message || parsed.next_question || 'Welcome! Where would you like to travel?',
          quick_replies: parsed.quick_replies,
          collected_data: parsed.collected_data,
          is_complete: parsed.is_complete,
          timestamp: Date.now(),
        }
        setMessages([agentMsg])
        setCollectedData(parsed.collected_data || {})
        setIsComplete(parsed.is_complete)
      } else {
        const fallbackMsg: ChatMessage = {
          id: generateId(),
          role: 'agent',
          content: 'Welcome to TravelGenie! I am your AI travel planning assistant. Tell me, where would you like to travel?',
          quick_replies: ['Paris, France', 'Tokyo, Japan', 'Bali, Indonesia', 'New York, USA'],
          timestamp: Date.now(),
        }
        setMessages([fallbackMsg])
      }
    } catch (err) {
      setError('Failed to start conversation. Please try refreshing the page.')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading || isGeneratingQuotation) return

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: text.trim(),
      timestamp: Date.now(),
    }

    setMessages(prev => [...prev, userMsg])
    setInputValue('')
    setIsLoading(true)
    setActiveAgentId(CONVERSATION_AGENT_ID)
    setError(null)

    try {
      const result = await callAIAgent(text.trim(), CONVERSATION_AGENT_ID, { session_id: sessionId })
      const parsed = parseConversationResponse(result)

      if (parsed) {
        const agentMsg: ChatMessage = {
          id: generateId(),
          role: 'agent',
          content: parsed.message || parsed.next_question || '',
          quick_replies: parsed.quick_replies,
          collected_data: parsed.collected_data,
          is_complete: parsed.is_complete,
          timestamp: Date.now(),
        }
        setMessages(prev => [...prev, agentMsg])
        if (parsed.collected_data) setCollectedData(parsed.collected_data)
        if (parsed.is_complete) setIsComplete(true)
      } else {
        const errMsg: ChatMessage = {
          id: generateId(),
          role: 'agent',
          content: result?.error || 'I encountered an issue processing your request. Could you try again?',
          timestamp: Date.now(),
        }
        setMessages(prev => [...prev, errMsg])
      }
    } catch (err) {
      setError('Failed to send message. Please try again.')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [isLoading, isGeneratingQuotation, sessionId])

  const handleGenerateQuotation = useCallback(async () => {
    if (isGeneratingQuotation) return

    setIsGeneratingQuotation(true)
    setActiveAgentId(QUOTATION_MANAGER_ID)
    setError(null)

    const prompt = `Generate a comprehensive travel quotation with the following details:
- Destination: ${collectedData?.destination || 'Not specified'}
- Travel Type: ${collectedData?.travel_type || 'Not specified'}
- Budget: ${collectedData?.budget || 'Not specified'}
- Duration: ${collectedData?.duration || 'Not specified'}
- Party Size: ${collectedData?.party_size || 'Not specified'}
- Interests: ${collectedData?.interests || 'Not specified'}
- Accessibility Needs: ${collectedData?.accessibility_needs || 'None'}

Please provide a detailed travel quotation including destination overview, must-visit places, transport options, local transport, must-try foods, hotel recommendations, booking tips, and additional recommendations.`

    try {
      const result = await callAIAgent(prompt, QUOTATION_MANAGER_ID)
      const parsed = parseQuotationResponse(result)

      let pdfUrl: string | undefined
      const artifactFiles = result?.module_outputs?.artifact_files
      if (Array.isArray(artifactFiles) && artifactFiles.length > 0) {
        pdfUrl = artifactFiles[0]?.file_url
      }

      if (parsed) {
        const quotationMsg: ChatMessage = {
          id: generateId(),
          role: 'agent',
          content: 'Your personalized travel quotation is ready! Here is your comprehensive guide:',
          quotation: parsed,
          pdfUrl: pdfUrl,
          timestamp: Date.now(),
        }
        setMessages(prev => [...prev, quotationMsg])
        setQuotationGenerated(true)
      } else {
        setError('Failed to generate quotation. The response could not be parsed.')
      }
    } catch (err) {
      setError('Failed to generate quotation. Please try again.')
    } finally {
      setIsGeneratingQuotation(false)
      setActiveAgentId(null)
    }
  }, [isGeneratingQuotation, collectedData])

  const handleNewTrip = useCallback(() => {
    setMessages([])
    setInputValue('')
    setIsLoading(false)
    setIsGeneratingQuotation(false)
    setCollectedData({})
    setIsComplete(false)
    setQuotationGenerated(false)
    setActiveAgentId(null)
    setError(null)
    setShowSampleData(false)
    const newSession = 'session-' + Math.random().toString(36).substring(2, 15)
    setSessionId(newSession)
    setHasInitialized(false)
  }, [])

  const handleQuickReply = useCallback((reply: string) => {
    if (!isLoading && !isGeneratingQuotation) {
      sendMessage(reply)
    }
  }, [isLoading, isGeneratingQuotation, sendMessage])

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault()
    if (inputValue.trim()) {
      sendMessage(inputValue)
    }
  }, [inputValue, sendMessage])

  // Determine which messages to display
  const displayMessages = showSampleData ? SAMPLE_MESSAGES : messages
  const displayCollectedData = showSampleData ? SAMPLE_COLLECTED_DATA : collectedData
  const displayIsComplete = showSampleData ? true : isComplete
  const displayQuotationGenerated = showSampleData ? true : quotationGenerated

  const getPlaceholderText = () => {
    if (isGeneratingQuotation) return 'Generating your quotation...'
    if (isComplete && !quotationGenerated) return 'Click "Generate Quotation" to get your travel plan'
    if (quotationGenerated) return 'Start a new trip to plan another adventure'
    return 'Type your message...'
  }

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans" >
        <div className="min-h-screen flex flex-col" style={{ background: 'linear-gradient(135deg, hsl(160 40% 94%) 0%, hsl(180 35% 93%) 30%, hsl(160 35% 95%) 60%, hsl(140 40% 94%) 100%)' }}>

          {/* Header */}
          <header className="sticky top-0 z-50">
            <GlassCard className="rounded-none border-t-0 border-x-0 px-4 py-3">
              <div className="max-w-3xl mx-auto flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center shadow-md" style={{ background: 'linear-gradient(135deg, hsl(160 85% 35%), hsl(160 85% 28%))' }}>
                    <FiCompass className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h1 className="text-lg font-semibold text-foreground tracking-tight" style={{ letterSpacing: '-0.01em' }}>TravelGenie</h1>
                    <p className="text-xs text-muted-foreground">AI Travel Guide</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                    <Switch
                      id="sample-toggle"
                      checked={showSampleData}
                      onCheckedChange={(checked) => setShowSampleData(checked)}
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleNewTrip}
                    className="rounded-[0.875rem] gap-1.5 text-xs"
                  >
                    <FiRefreshCw className="w-3.5 h-3.5" />
                    New Trip
                  </Button>
                </div>
              </div>
            </GlassCard>
          </header>

          {/* Chat Area */}
          <div className="flex-1 overflow-hidden">
            <div className="max-w-3xl mx-auto h-full flex flex-col" style={{ height: 'calc(100vh - 130px)' }}>
              <div ref={scrollRef} className="flex-1 overflow-y-auto py-4 space-y-4">

                {/* Welcome state when no messages */}
                {displayMessages.length === 0 && !isLoading && (
                  <div className="flex flex-col items-center justify-center py-16 px-4">
                    <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4 shadow-lg" style={{ background: 'linear-gradient(135deg, hsl(160 85% 35%), hsl(160 85% 28%))' }}>
                      <FiCompass className="w-8 h-8 text-white" />
                    </div>
                    <h2 className="text-xl font-semibold text-foreground mb-2">Welcome to TravelGenie</h2>
                    <p className="text-sm text-muted-foreground text-center max-w-sm">Your AI-powered travel planning assistant. I will help you plan the perfect trip by understanding your preferences and generating a detailed travel quotation.</p>
                  </div>
                )}

                {/* Messages */}
                {displayMessages.map((msg) => (
                  <div key={msg.id}>
                    {msg.role === 'user' ? (
                      <div className="flex items-start gap-3 px-4 justify-end">
                        <div className="max-w-[80%] px-4 py-3 rounded-[0.875rem] rounded-br-sm text-white text-sm" style={{ background: 'hsl(160 85% 35%)' }}>
                          {msg.content}
                        </div>
                        <UserAvatar />
                      </div>
                    ) : (
                      <div className="flex items-start gap-3 px-4">
                        <AgentAvatar />
                        <div className="max-w-[80%]">
                          <GlassCard className="px-4 py-3">
                            <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(msg.content)}</div>
                          </GlassCard>
                          {/* Quick replies */}
                          {Array.isArray(msg.quick_replies) && msg.quick_replies.length > 0 && (
                            <QuickReplyChips
                              replies={msg.quick_replies}
                              onSelect={handleQuickReply}
                              disabled={isLoading || isGeneratingQuotation || showSampleData || msg.id !== displayMessages[displayMessages.length - 1]?.id}
                            />
                          )}
                        </div>
                      </div>
                    )}

                    {/* Show quotation if present in message */}
                    {msg.quotation && (
                      <QuotationDisplay quotation={msg.quotation} pdfUrl={msg.pdfUrl} />
                    )}
                  </div>
                ))}

                {/* Travel Summary Card - shows when complete */}
                {displayIsComplete && !displayQuotationGenerated && (
                  <TravelSummaryCard data={displayCollectedData} />
                )}

                {/* Sample Quotation Display */}
                {showSampleData && displayIsComplete && (
                  <>
                    <div className="flex items-start gap-3 px-4">
                      <AgentAvatar />
                      <GlassCard className="px-4 py-3 max-w-[80%]">
                        <p className="text-sm text-foreground">Your personalized travel quotation is ready! Here is your comprehensive guide:</p>
                      </GlassCard>
                    </div>
                    <QuotationDisplay quotation={SAMPLE_QUOTATION} pdfUrl="https://example.com/sample-quotation.pdf" />
                  </>
                )}

                {/* Loading indicator */}
                {isLoading && <TypingIndicator />}

                {/* Quotation loading skeleton */}
                {isGeneratingQuotation && <QuotationLoadingSkeleton />}

                {/* Error message */}
                {error && (
                  <div className="mx-4">
                    <div className="flex items-start gap-2.5 p-3 rounded-[0.875rem] bg-red-50 border border-red-200">
                      <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-red-500" />
                      <div>
                        <p className="text-sm font-medium text-red-800">Error</p>
                        <p className="text-xs text-red-600">{error}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Generate Quotation CTA */}
                {displayIsComplete && !displayQuotationGenerated && !isGeneratingQuotation && !showSampleData && (
                  <div className="px-4">
                    <Button
                      onClick={handleGenerateQuotation}
                      className="w-full h-12 rounded-[0.875rem] text-sm font-semibold shadow-lg transition-all duration-200 hover:shadow-xl hover:opacity-90"
                      style={{ background: 'linear-gradient(135deg, hsl(160 85% 35%), hsl(160 85% 28%))', color: 'white' }}
                    >
                      <FiCompass className="w-5 h-5 mr-2" />
                      Generate My Travel Quotation
                    </Button>
                  </div>
                )}

                {/* New Trip CTA after quotation */}
                {(displayQuotationGenerated || (showSampleData && displayIsComplete)) && (
                  <div className="px-4 pb-2">
                    <Button
                      onClick={handleNewTrip}
                      variant="outline"
                      className="w-full h-11 rounded-[0.875rem] text-sm font-medium gap-2"
                    >
                      <FiRefreshCw className="w-4 h-4" />
                      Start New Trip
                    </Button>
                  </div>
                )}

                {/* Agent Status Panel */}
                <div className="px-4 pt-2 pb-4">
                  <AgentStatusPanel activeAgentId={activeAgentId} />
                </div>
              </div>
            </div>
          </div>

          {/* Input Bar - Fixed bottom */}
          <div className="sticky bottom-0 z-40">
            <GlassCard className="rounded-none border-b-0 border-x-0 px-4 py-3">
              <form onSubmit={handleSubmit} className="max-w-3xl mx-auto flex items-center gap-2">
                <Input
                  ref={inputRef}
                  value={showSampleData ? '' : inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={getPlaceholderText()}
                  disabled={isLoading || isGeneratingQuotation || showSampleData || quotationGenerated}
                  className="flex-1 h-11 rounded-[0.875rem] border-border bg-white/50 backdrop-blur-sm text-sm"
                  style={{ letterSpacing: '-0.01em' }}
                />
                <Button
                  type="submit"
                  disabled={isLoading || isGeneratingQuotation || !inputValue.trim() || showSampleData || quotationGenerated}
                  className="h-11 w-11 rounded-[0.875rem] p-0 flex-shrink-0 shadow-md transition-all duration-200 hover:shadow-lg"
                  style={{ background: 'hsl(160 85% 35%)' }}
                >
                  <FiSend className="w-4 h-4 text-white" />
                </Button>
              </form>
            </GlassCard>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
