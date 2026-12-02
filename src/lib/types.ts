
import { Timestamp } from "firebase/firestore";

export type SellerType = 'Golf Course' | 'Bowling Center';

export const sellerTypes: readonly SellerType[] = [
  'Golf Course',
  'Bowling Center'
];

export type PaymentMethodType = 'Pay at Delivery' | 'Digital Payment' | 'Member Account';

export interface MapUpdateSettings {
  frequencySeconds: number;
  activeStages: string[];
}

export interface OrderFulfillmentThresholds {
  maxOrderAcknowledgeSeconds: number;
  warningOrderProcessingMinutes: number;
  maxOrderProcessingMinutes: number;
  // Auto-throttle: once a mode's live in-flight order count (Placed +
  // Preparing + Out for Delivery) reaches maxQueueSize, new orders stop
  // being accepted until the count drops back to resumeQueueSize (a lower
  // bar than maxQueueSize, so it doesn't flap open/closed at the boundary).
  // Undefined/0 maxQueueSize means auto-throttle is off for this mode.
  // When queueScalesWithStaff is true, both numbers are a PER-STAFF
  // multiplier (effective threshold = value x active staff on this mode)
  // instead of a flat count - e.g. Beverage Cart capacity scales with how
  // many carts/staff are out, while Clubhouse/Lane Delivery are usually
  // capped by a fixed kitchen throughput regardless of staff headcount.
  maxQueueSize?: number;
  resumeQueueSize?: number;
  queueScalesWithStaff?: boolean;
}

export interface VenueHealthSettings {
  warningManagerInactivityDays: number;
  warningVenueInactivityDays: number;
}

export interface SolutionConfig {
  supportEmail: string;
  logoUrl?: string;
  mapUpdateSettings?: Record<string, MapUpdateSettings>;
  dailyResetHour?: number; // 0-23
  staffIdleTimeoutMinutes?: number; // Backgrounded staff terminal auto-signout threshold; defaults to 30
  smsNotificationsEnabled?: boolean;
  smsTemplates?: Partial<Record<'preparing' | 'outForDelivery' | 'delivered' | 'findMe' | 'refundFull' | 'refundPartial', string>>; // Koop admin's rewording of the patron texts; a message not here uses its default (see lib/sms-templates.ts)
  patronGpsRefreshIntervalSeconds?: number; // Frequency of location broadcasts from the patron's own device (order tracking map)
  driverGpsPollIntervalSeconds?: number; // Frequency staff/driver devices poll and broadcast their own position
  patronGpsStaleThresholdSeconds?: number;
  gpsFreshnessThresholds?: {
    hot: number;
    warm: number;
    cold: number;
  };
  venueHealthSettings?: VenueHealthSettings;
  orderThresholds?: Record<string, OrderFulfillmentThresholds>; // Master defaults by Mode
  enabledModes?: string[]; // Globally authorized modes by Koop Admin
  stripeFeePercent?: number; // Stripe's card rate (%), used only to estimate a venue's card fee in reports until the actual fee is recorded on the order
  stripeFeeFixed?: number; // Stripe's fixed card fee in cents, used the same way
  ackTargetPercent?: number; // Goal for the share of orders acknowledged within the venue's max acknowledge time (1-100); defaults to 90
  updatedAt: Timestamp;
}

export interface Venue {
  venueId: string;
  name: string;
  ownerUid: string;
  stripeAccountId?: string;
  stripeConnectId?: string;
  solutionFeeFixed?: number; // Cents Koop gives up from its convenience fee on each card order, so the venue keeps them toward Stripe's processing fee (Koop's application fee = convenience fee - this); Stripe charges the venue's own account the rest of its fee (direct charges)
  solutionFeePercent?: number;
  patronConvenienceFee?: number; // Master fee in cents
  serviceFees?: Record<string, number>; // Individual overrides in cents
  payoutsEnabled?: boolean;
  // What Stripe last told us about the venue's connected account (kept current by the account.updated
  // webhook and the Check Stripe Status button).
  chargesEnabled?: boolean;
  stripeDetailsSubmitted?: boolean;
  stripeRequirementsDue?: number;   // things Stripe still wants from the venue
  stripePastDue?: number;           // of those, how many are overdue
  stripeDisabledReason?: string | null;
  stripeStatusUpdatedAt?: Timestamp;
  applePayStatus?: string | null;   // Whether Apple Pay is active for this venue's Stripe account (registered by the server)
  googlePayStatus?: string | null;
  walletsCheckedAt?: Timestamp;
  monthlySolutionFee?: number;
  serviceStartDate?: Timestamp;
  isFoundingPartner?: boolean;
  isDemo?: boolean;
  stripeOnboardingComplete?: boolean;
  enabledPaymentMethods?: PaymentMethodType[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'Staff' | 'Manager';
  /** Legacy: PINs now live in sellers/{id}/staffSecrets (venue admin only); old records may still carry one until moved. */
  pin?: string;
  isActive: boolean;
  activeMode?: string; // Current shift assignment (Bevcart, Clubhouse, etc)
  activeSessionId?: string; // Set fresh on every shift login; a mismatch on a driver device means another device has since signed in with this PIN, so that device signs itself out
  isAvailable?: boolean; // Personal "stepping away" toggle during a shift - undefined/true means available. Distinct from the venue-wide mode open/closed flag on Seller, which only the venue admin can change.
  createdAt: Timestamp;
  latitude?: number;
  longitude?: number;
  lastActive?: Timestamp;
  // Set fresh on every PIN login to whichever device the login happened on
  // (see PushDevice) - a shared terminal always pushes to whoever is
  // currently signed in on it, and a staff member who logs in from a
  // different device gets it moved there too. The push subscription itself
  // lives on the device doc, not here - it's set up once in Safari before
  // the app is ever added to the Home Screen (see push-notifications.ts).
  currentDeviceId?: string;
}

// A browser/device's Web Push subscription, set up once from Safari before
// the PWA is added to the Home Screen - calling Notification.requestPermission()
// from inside the already-installed standalone app ejects it into Safari
// chrome on this iOS build, confirmed on-device, regardless of gesture
// gating. Keyed by a random id generated client-side and cached in
// localStorage, independent of any specific staff member, so a shared
// terminal's subscription survives across every staff member who logs
// into it (see StaffMember.currentDeviceId).
export interface PushDevice {
  id: string;
  sellerId: string;
  subscription: PushSubscriptionJSON;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Seller {
  id: string;
  ownerId?: string;
  courseName: string;
  type: SellerType;
  menuTypes: string[];
  halfwayHouseCount?: number;
  halfwayHouseNames?: string[];
  laneCount?: number;
  tableCount?: number;
  /** Golf: holes on the course (patron picks one when location sharing is off). Defaults to 18. */
  holeCount?: number;
  /** Golf: also offer "Driving Range" as a place to deliver to. */
  hasDrivingRange?: boolean;
  /** Golf: about how many minutes a group takes to play a hole (default 13). Staff see how far a patron's hole has aged by it. */
  minutesPerHole?: number;
  /** Founding Member scorecard pass marks, by measure (set by the Koop admin). */
  pilotTargets?: Record<string, number>;
  streetAddress: string;
  city: string;
  state: string;
  zip: string;
  latitude: number;
  longitude: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  serviceFee: number; // Legacy/Master fee in dollars
  serviceFees?: Record<string, number>; // Individual overrides in dollars
  taxRate: number; // Venue-wide default sales tax %, used for any mode without its own rate in taxRates
  taxRates?: Record<string, number>; // Sales tax % per service mode, set by the venue admin (0 = no tax)
  status: 'Active' | 'Inactive';
  isFoundingPartner?: boolean;
  bevcartActive?: boolean;
  clubhouseActive?: boolean;
  lanedeliveryActive?: boolean;
  // Staff-initiated "stop taking new orders" pause, separate from the
  // *Active flags above (which only the venue owner controls and mean
  // "this mode is part of today's operation at all"). Any active staff
  // member on a mode can flip its paused flag from their terminal when a
  // spike is more than they can handle; existing in-flight orders are
  // never affected, only new ones. A mode is orderable only when *Active
  // is true AND neither PausedByStaff nor AutoThrottled is true.
  bevcartPausedByStaff?: boolean;
  clubhousePausedByStaff?: boolean;
  lanedeliveryPausedByStaff?: boolean;
  // System-computed twin of the flags above - set/cleared by a staff
  // terminal page comparing its mode's live queue size against
  // orderThresholds[mode].maxQueueSize/resumeQueueSize (see
  // OrderFulfillmentThresholds). Kept separate from PausedByStaff so the UI
  // can show *why* a mode stopped taking orders.
  bevcartAutoThrottled?: boolean;
  clubhouseAutoThrottled?: boolean;
  lanedeliveryAutoThrottled?: boolean;
  lastActive?: Timestamp;
  healthSettings?: VenueHealthSettings;
  orderThresholds?: Record<string, OrderFulfillmentThresholds>; // Venue overrides by Mode
  stripeAccountId?: string;
  stripeOnboardingComplete?: boolean;
  categoryVisibility?: Record<string, string[]>; // Map of Mode -> Array of Enabled Category Names
  enabledPaymentMethods?: PaymentMethodType[];
  qrActive?: boolean;
  qrSecret?: string;
  // Koop-admin-set name for print marketing materials (cart sticker, yard
  // sign) - kept distinct from courseName since the operational name shown
  // in-app isn't always what a venue wants printed on physical signage.
  // Falls back to courseName when unset.
  marketingVenueName?: string;
  // Print-ready files Koop has generated and uploaded to Storage for this
  // venue. Only set/replaced by the Koop admin's "Recreate" action - never
  // regenerated silently, so a file already sent to a physical printer
  // can't drift out from under them without a deliberate action.
  printAssets?: {
    cartSticker?: { url: string; generatedAt: Timestamp };
    yardSign?: { url: string; generatedAt: Timestamp };
  };
}

export type Category = 'Featured' | 'Beer' | 'Spirits' | 'Soft Drinks' | 'Snacks' | 'Other' | 'Handhelds' | 'Appetizers' | 'Entrees' | 'Pizza' | 'Salad' | 'Dessert' | 'Kids';

export const categories: readonly Category[] = [
  'Featured',
  'Beer',
  'Spirits',
  'Soft Drinks',
  'Snacks',
  'Other',
  'Handhelds',
  'Appetizers',
  'Entrees',
  'Pizza',
  'Salad',
  'Dessert',
  'Kids'
];

// Coarse food/beverage grouping per category, used to pick a complementary
// upsell suggestion (e.g. offer food when the cart is all drinks). 'other'
// categories don't participate in that matching either direction - they're
// still eligible items, just not used to judge cart composition.
export const CATEGORY_SUPERTYPE: Record<Category, 'food' | 'beverage' | 'other'> = {
  'Featured': 'other',
  'Beer': 'beverage',
  'Spirits': 'beverage',
  'Soft Drinks': 'beverage',
  'Snacks': 'food',
  'Other': 'other',
  'Handhelds': 'food',
  'Appetizers': 'food',
  'Entrees': 'food',
  'Pizza': 'food',
  'Salad': 'food',
  'Dessert': 'food',
  'Kids': 'food',
};

export interface ModifierOption {
  id: string;
  name: string;
  priceAdjustment: number;
  isAvailable: boolean;
}

export interface ModifierGroup {
  id: string;
  sellerId: string;
  name: string;
  minSelection: number;
  maxSelection: number;
  options: ModifierOption[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface StarterModifierGroup {
  id?: string;
  name: string;
  venueType: string[]; // ['golf', 'bowling']
  category: string; // 'food', 'beverage', 'universal'
  selectionType: 'single' | 'multi';
  required: boolean;
  options: { label: string; priceModifier: number }[];
  sortOrder: number;
}

export interface StarterMenuItem {
  id?: string;
  name: string;
  description: string;
  price: number;
  category: 'food' | 'beverage' | 'alcohol' | string;
  venueType: string[]; // ['golf', 'bowling']
  serviceMode: 'beverageCart' | 'clubhouse' | 'laneService';
  suggestedModifierGroups?: string[];
  sortOrder: number;
  imageUrl?: string;
}

export interface MenuItem {
    id: string;
    name: string;
    description: string;
    price: number;
    category: Category;
    rank: number;
    imageUrl?: string;
    availableOn?: string[];
    featuredOn?: string[]; // Mode-specific featured flag
    upsellEligible?: string[]; // Mode-specific flag - candidate for the Review-screen upsell rail, same shape as featuredOn so it can never dangle on a deleted/renamed item
    menuRanks?: Record<string, number>; // Mode-specific sort ranking within category
    featuredRanks?: Record<string, number>; // Mode-specific sort ranking within Featured category
    isAvailable?: boolean; // Permanent, admin-only, global on/off switch
    outOfStockModes?: string[]; // Modes where staff have temporarily 86'd this item (out of stock right now on that cart/station), independent of isAvailable
    modifierGroupIds?: string[]; // References to ModifierGroup IDs
}

export interface OrderItem extends MenuItem {
  quantity: number;
  cartId: string;
  selectedModifiers?: Record<string, ModifierOption[]>;
}

export interface Order {
  id: string;
  sellerId: string;
  buyerProfileId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  menuType: string;
  menuTypeLocation?: string;
  /** Absent when the patron's location was unavailable (e.g. blocked) or the menu doesn't need one. */
  deliveryLocation?: {
    latitude: number;
    longitude: number;
  };
  /** Where the patron said they are ('7' or 'Driving Range') when they didn't share location. */
  deliveryHole?: string;
  /** Optional: where on that hole (Tee, Fairway or Green), when the patron said. */
  deliveryHolePosition?: 'Tee' | 'Fairway' | 'Green';
  /** Version of the Patron Terms & Conditions the patron agreed to, and when. */
  termsAcceptedVersion?: string;
  termsAcceptedAt?: Timestamp;
  deliveryHoleUpdatedAt?: Timestamp;
  lastGpsUpdate?: Timestamp;
  refreshRequestedAt?: Timestamp;
  items: OrderItem[];
  subtotal: number;
  serviceFee: number;
  tax: number;
  tip: number;
  total: number;
  status: 'Placed' | 'Preparing' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
  createdAt: Timestamp;
  updatedAt?: Timestamp;
  acknowledgedAt?: Timestamp;
  deliveredAt?: Timestamp;
  // Whoever currently holds this order - the driver working it end-to-end
  // (Beverage Cart), or, for Clubhouse/Lane Delivery, whichever stage
  // (prep vs. delivery) is presently in progress. Cleared back to
  // undefined by an explicit Unclaim, or by the Preparing -> Out for
  // Delivery transition on Clubhouse/Lane Delivery, so a runner has to
  // claim it themselves rather than inheriting the kitchen's claim.
  assignedStaffId?: string;
  assignedStaffName?: string;
  // Snapshot of who claimed/prepped the order during the Preparing stage,
  // kept for display after the claim resets for the delivery stage
  // (Clubhouse/Lane Delivery only - Beverage Cart has no separate stages).
  preparedByStaffId?: string;
  preparedByStaffName?: string;
  paymentMethod?: PaymentMethodType;
  stripePaymentIntentId?: string; // The card payment's Stripe reference, for matching deposits
  stripeFee?: number; // What Stripe charged the venue to process this card payment (dollars), recorded when the payment completes
  koopFee?: number;   // Koop's application fee on this card payment (dollars), recorded the same way
  refundedAmount?: number; // Total refunded to the patron so far (dollars). Stripe and the venue keep their fees; Koop's fee is not refunded.
  refundStatus?: 'Refunded' | 'Partially Refunded';
  refunds?: { id: string; amount: number; at: Timestamp; by: string; reason?: string; note?: string }[];
  // A staff member's request for the venue admin to refund this card order. The admin approves it by refunding the
  // order, or declines it; staff never see the admin's note.
  // The patron's thumbs up or down after delivery (saved by the rateOrder function). A thumbs down needs a reason and
  // shows in the venue admin's Needs attention list until someone marks it handled.
  rating?: {
    score: 'up' | 'down';
    reason?: string;
    comment?: string;
    ratedAt: Timestamp;
    handledAt?: Timestamp;
    handledBy?: string;
    handledNote?: string;
  };
  refundRequest?: {
    status: 'Requested' | 'Approved' | 'Declined';
    reason: string;
    note?: string;
    requestedByStaffId: string;
    requestedByStaffName: string;
    requestedAt: Timestamp;
    resolvedAt?: Timestamp;
    resolvedBy?: string;
    resolutionNote?: string;
  };
  // Set once the "running late" staff push fires, so the scheduled check
  // never re-sends it on every pass for the same order.
  lateAlertSentAt?: Timestamp;
  // Set by the nightly Operational Reset ("Operational Reset: ...") when it cancels an unfinished order.
  notes?: string;
}

// A frozen, one-time-written daily bookkeeping total for a single venue +
// service mode + calendar day, used by the Sales Report tab. Once a day is
// over, its numbers are locked in permanently (Firestore rules deny update
// to anyone but a super admin) so a later change to the venue's fee
// settings, or an order status edited after the fact, can never silently
// rewrite a day the venue owner already logged in their own bookkeeping.
export interface DailySalesLock {
  sellerId: string;
  date: string; // 'yyyy-MM-dd', local calendar day
  menuType: string;
  netPayout: number; // dollars - the venue's own revenue, Koop's cut already excluded
  tax: number;
  tip: number;
  orderCount: number;
  cardFees?: number; // Stripe's processing fees on the day's card orders, already taken out of netPayout (absent on days locked before fees were tracked)
  cardFeesEstimated?: boolean; // true when some of cardFees were estimates at the moment the day was locked
  // What the daily summary shows (absent on days locked before it was added; those are worked out from the orders):
  sales?: number;          // items sold
  totalCollected?: number; // what patrons paid
  fees?: number;           // card processing and service fees together
  depositGross?: number;   // the deposit for card orders before any refund
  nonCardOrders?: number;  // orders not paid by card
  lockedAt: Timestamp;
}

export interface Prospect {
  id: string;
  venueName: string;
  venueType: SellerType;
  stage: 'Contacted' | 'Demo Scheduled' | 'Proposal Sent' | 'Closed' | 'Lost';
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  notes?: string;
  assignedRepId: string;
  assignedRepName: string;
  launchFeeQuoted: number;
  monthlyFee: number;
  estVolume: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SalesActivity {
  id: string;
  prospectId: string;
  venueName: string;
  type: 'Call' | 'Email' | 'Visit' | 'Meeting';
  notes: string;
  date: Timestamp;
  repId: string;
  repName: string;
}

export type ProspectStage = Prospect['stage'];

export interface SellerAdminRole {
  userName: string;
  email: string;
  sellerId: string;
  courseName: string;
  assignedAt: Timestamp;
}

// A Koop team login: can use the Koop admin for day-to-day setup work, without the super admin's full powers.
export interface KoopTeamRole {
  userName: string;
  email: string;
  uid: string;
  addedBy?: string | null;
  assignedAt: Timestamp;
}

export type LeadStage = 'Cold Lead' | 'On-Site Meeting' | 'Demo' | 'Offer' | 'Closed' | 'Dead';

// One thing the founder did with a lead: a call, a visit, a demo. Kept in leads/{id}/contacts.
export type LeadContactType = 'Call' | 'Text' | 'Email' | 'Visit' | 'Demo' | 'Meeting';

export interface LeadContact {
  id: string;
  date: string;          // yyyy-MM-dd, the day it happened
  type: LeadContactType;
  notes: string;
  createdAt: Timestamp;
}

// Koop admin Sales CRM. One record per venue being sold to; blanks are stored as null/'' (never undefined).
export interface Lead {
  id: string;
  venueName: string;
  streetAddress: string;
  city: string;
  state: string;
  zip: string;
  county: string;
  contactName: string;
  contactTitle?: string; // the contact's job title at the venue, for example General Manager
  phone: string;
  email: string;
  venueType: 'Golf Course' | 'Bowling Center';
  stage: LeadStage;
  // Where the lead stands in the funnel and what has been quoted.
  launchFeeQuoted?: number | null;
  monthlyFeeQuoted?: number | null;
  stageChangedAt?: Timestamp;
  posSystem?: string;   // the point-of-sale system they use today, as typed (for example Square or Toast)
  // Kept in step with the contact log so the list can show it without reading every log.
  lastContactDate?: string | null;
  contactCount?: number;
  marketFitData: {
    golf?: {
      holes?: number | null;
      rackRatePeak?: number | null;           // green fee, peak season
      hasBevCart?: boolean;
      hasClubhouseKitchen?: boolean;
      bevCartCount?: number | null;           // carts on the course at once (not for outings)
      bevCartOperators?: number | null;
      bevCartRevenuePerRound?: number | null; // dollars of beverage cart sales per round
      roundsAnnually?: number | null;
      bevCartAnnualRevenue?: number | null;
    };
    bowling?: {
      lanesCount?: number | null;
      hasBar?: boolean;
      hasKitchen?: boolean;
      fbAnnualRevenue?: number | null;
    };
  };
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
