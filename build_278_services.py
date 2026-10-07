import json

SERVICES_DATA = [
  # 1-12: Core Digital & Identity
  (1, "Social Media", "Core Digital & Identity", "Social networking platform for community engagement and connectivity."),
  (2, "Social Feed", "Core Digital & Identity", "Real-time dynamic feed of updates, posts, and announcements."),
  (3, "Social Posts", "Core Digital & Identity", "User and business post creation with rich media sharing."),
  (4, "Social Chat", "Core Digital & Identity", "Direct messaging and real-time private communication channels."),
  (5, "User Profiles", "Core Digital & Identity", "Comprehensive digital identity and user profile management."),
  (6, "ZIN Identity", "Core Digital & Identity", "Zyngram Identification Number (ZIN) for unified platform identity."),
  (7, "Community Groups", "Core Digital & Identity", "Interest-based and neighborhood community discussion groups."),
  (8, "User Connections", "Core Digital & Identity", "Peer-to-peer social connections and professional networking."),
  (9, "Content Sharing", "Core Digital & Identity", "Multi-format content dissemination across user networks."),
  (10, "Content Discovery", "Core Digital & Identity", "Algorithmic discovery of trending local content and updates."),
  (11, "Notifications", "Core Digital & Identity", "Instant transactional, community, and platform alerts."),
  (12, "User Activity History", "Core Digital & Identity", "Auditable log of user engagements, actions, and transactions."),

  # 13-26: Commerce & Marketplace
  (13, "E-Commerce Marketplace", "Commerce & Marketplace", "Multi-vendor digital retail catalog and marketplace."),
  (14, "Product Discovery", "Commerce & Marketplace", "Categorized product search and recommendation engine."),
  (15, "Online Shopping", "Commerce & Marketplace", "Seamless cart-to-checkout consumer shopping flow."),
  (16, "Local Business Listings", "Commerce & Marketplace", "Directory of verified local physical businesses and shops."),
  (17, "Business Profiles", "Commerce & Marketplace", "Commercial storefronts with catalog, contact, and hours."),
  (18, "Service Marketplace", "Commerce & Marketplace", "On-demand marketplace for booking professional and local services."),
  (19, "Service Discovery", "Commerce & Marketplace", "Location-aware discovery of nearby service providers."),
  (20, "Service Requests", "Commerce & Marketplace", "Customer quote and service fulfillment request flow."),
  (21, "Offers", "Commerce & Marketplace", "Dynamic merchant discounts, promotional campaigns, and coupons."),
  (22, "Deals", "Commerce & Marketplace", "Flash deals and group buying opportunities for community savings."),
  (23, "Cart & Order Management", "Commerce & Marketplace", "Integrated shopping cart, order tracking, and invoice history."),
  (24, "Customer Reviews", "Commerce & Marketplace", "Verified feedback and rating system for merchants and services."),
  (25, "Seller Support", "Commerce & Marketplace", "Merchant dispute handling, catalog assistance, and seller helpdesk."),
  (26, "Business Onboarding", "Commerce & Marketplace", "Streamlined verification and digital storefront setup for merchants."),

  # 27-38: Payments & Wallet
  (27, "Digital Payments", "Payments & Wallet", "Unified digital transaction processing for utilities and commerce."),
  (28, "Zyngram Wallet", "Payments & Wallet", "Core digital wallet for balances, peer transfers, and checkouts."),
  (29, "Credits Wallet", "Payments & Wallet", "Dedicated wallet for earned platform credits and service discounts."),
  (30, "Promotional Wallet", "Payments & Wallet", "Wallet holding campaign bonuses and limited-time promotional credits."),
  (31, "Wallet Recharge", "Payments & Wallet", "Instant wallet top-up via UPI, cards, and net banking."),
  (32, "Wallet Transactions", "Payments & Wallet", "Double-entry auditable ledger of all wallet movements."),
  (33, "Wallet Rewards", "Payments & Wallet", "Cashback points and loyalty credits on eligible transactions."),
  (34, "Wallet History", "Payments & Wallet", "Exportable transaction statements and receipts."),
  (35, "Merchant Payments", "Payments & Wallet", "Instant QR and digital settlement to merchant accounts."),
  (36, "User-to-Business Payments", "Payments & Wallet", "Commercial invoicing and bill settlements between users and stores."),
  (37, "Payout Processing", "Payments & Wallet", "Automated commission and merchant bank disbursements."),
  (38, "Digital Credits", "Payments & Wallet", "Convertible reward units usable across all 278 services."),

  # 39-50: Daily-Life Services
  (39, "Food Delivery", "Daily-Life Services", "Online ordering from local restaurants and cloud kitchens."),
  (40, "Grocery Services", "Daily-Life Services", "Fresh produce and daily essentials delivery from neighborhood stores."),
  (41, "Ride Services", "Daily-Life Services", "On-demand two-wheeler and four-wheeler ride booking."),
  (42, "Local Transport", "Daily-Life Services", "Hyperlocal transit matching and shuttle coordination."),
  (43, "Home Delivery", "Daily-Life Services", "Same-day doorstep delivery of packages and parcels."),
  (44, "Daily-Life Utilities", "Daily-Life Services", "Routine utility payments including mobile, power, water, and gas."),
  (45, "Local Service Booking", "Daily-Life Services", "On-demand appointment booking with verified neighborhood artisans."),
  (46, "Appointment Booking", "Daily-Life Services", "Digital scheduling for professional and medical consultations."),
  (47, "Travel Services", "Daily-Life Services", "Inter-city bus, rail, and regional transit booking."),
  (48, "Hospitality Services", "Daily-Life Services", "Local homestay, lodge, and regional hospitality bookings."),
  (49, "Event Services", "Daily-Life Services", "Local community gathering, venue, and cultural event ticketing."),
  (50, "Personal Convenience Services", "Daily-Life Services", "Errand running and personalized home assistance."),

  # 51-62: Education & Skills
  (51, "Education Services", "Education & Skills", "Educational resource directory and coaching discovery."),
  (52, "E-Learning", "Education & Skills", "Interactive self-paced digital courses and modular video learning."),
  (53, "Course Discovery", "Education & Skills", "Skill-based search for certified professional and vocational courses."),
  (54, "Skill Development", "Education & Skills", "Practical vocational and technical skill enhancement modules."),
  (55, "Study Support", "Education & Skills", "Peer tutoring, academic notes exchange, and study circles."),
  (56, "Training Programs", "Education & Skills", "Structured corporate and enterprise training bootcamps."),
  (57, "Student Opportunities", "Education & Skills", "Internships, campus ambassador gigs, and student scholarships."),
  (58, "Career Guidance", "Education & Skills", "Mentorship and career pathway advisory from industry experts."),
  (59, "Learning Communities", "Education & Skills", "Collaborative study groups and topic-focused learning forums."),
  (60, "Certification Support", "Education & Skills", "Assessment tracking and industry-recognized skill credentials."),
  (61, "Employer Training", "Education & Skills", "Workplace training solutions for SME and franchise staff."),
  (62, "Institution Partnerships", "Education & Skills", "Collaborations with colleges, academies, and universities."),

  # 63-73: Healthcare & Wellness
  (63, "Healthcare Services", "Healthcare & Wellness", "Comprehensive directory of verified healthcare providers."),
  (64, "Health & Wellness", "Healthcare & Wellness", "Preventative health tips, nutrition guidance, and wellness programs."),
  (65, "Clinic Discovery", "Healthcare & Wellness", "Geo-located discovery of nearby medical clinics and doctors."),
  (66, "Hospital Services", "Healthcare & Wellness", "Information on specialty departments and emergency hospital care."),
  (67, "Diagnostic Services", "Healthcare & Wellness", "Home sample pickup and digital test report management."),
  (68, "Health Information", "Healthcare & Wellness", "Medically vetted health awareness articles and guidance."),
  (69, "Wellness Programs", "Healthcare & Wellness", "Custom health and lifestyle coaching initiatives."),
  (70, "Fitness Services", "Healthcare & Wellness", "Gym discovery, personal fitness trainer booking, and yoga passes."),
  (71, "Health Communities", "Healthcare & Wellness", "Support groups for wellness, fitness goals, and recovery."),
  (72, "Appointment Support", "Healthcare & Wellness", "Digital queue tokens and teleconsultation scheduling."),
  (73, "Healthcare Business Profiles", "Healthcare & Wellness", "Verified listings for pharmacies, diagnostic labs, and clinics."),

  # 74-85: Employment & Careers
  (74, "Employment Opportunities", "Employment & Careers", "Full-time, part-time, and contractual job listings."),
  (75, "Job Discovery", "Employment & Careers", "Intelligent job search by skill, experience, and location."),
  (76, "Candidate Profiles", "Employment & Careers", "Digital resume builder highlighting verified credentials."),
  (77, "Employer Profiles", "Employment & Careers", "Verified company recruitment pages and employer branding."),
  (78, "Recruitment Connections", "Employment & Careers", "Direct interview scheduling between hiring managers and applicants."),
  (79, "Career Opportunities", "Employment & Careers", "Lateral hiring and career progression openings."),
  (80, "Freelance Work Opportunities", "Employment & Careers", "Milestone-based independent freelance projects."),
  (81, "Work-from-Home Opportunities", "Employment & Careers", "Remote employment and digital task-based earnings."),
  (82, "Skill-to-Job Matching", "Employment & Careers", "Automated algorithmic matching of candidate capabilities to job specs."),
  (83, "Career Communities", "Employment & Careers", "Industry-specific networking circles and job referral boards."),
  (84, "Employer Onboarding", "Employment & Careers", "Corporate registration and recruitment compliance verification."),
  (85, "Talent Pipeline", "Employment & Careers", "Pre-screened talent pools for rapid enterprise hiring."),

  # 86-96: Creator & Content Economy
  (86, "Content Creator Mobilization", "Creator & Content Economy", "Onboarding and empowering regional digital creators."),
  (87, "Creator Profiles", "Creator & Content Economy", "Portfolios showcasing creator work, metrics, and media kits."),
  (88, "Content Publishing", "Creator & Content Economy", "Multi-channel publishing of articles, podcasts, and video shorts."),
  (89, "Creator Discovery", "Creator & Content Economy", "Directory of regional influencers and content specialists."),
  (90, "Audience Building", "Creator & Content Economy", "Tools to cultivate, segment, and engage follower bases."),
  (91, "Content Engagement", "Creator & Content Economy", "Interactive polls, comments, and community discussions."),
  (92, "Creator Opportunities", "Creator & Content Economy", "Brand sponsorship deals and paid campaign matching."),
  (93, "Content Rewards", "Creator & Content Economy", "Monetization rewards based on engagement and readership."),
  (94, "Creator Communities", "Creator & Content Economy", "Collaborative mastermind groups for digital storytellers."),
  (95, "Digital Promotion", "Creator & Content Economy", "Amplification tools for boosting creator visibility."),
  (96, "Creator Collaboration", "Creator & Content Economy", "Co-creation spaces for collaborative multimedia projects."),

  # 97-111: Self-Earning Activities
  (97, "Social Media Mining", "Self-Earning Activities", "Earning credits through curated social content curation."),
  (98, "Contest Rewards", "Self-Earning Activities", "Prizes for winning design, writing, and platform competitions."),
  (99, "Quiz Rewards", "Self-Earning Activities", "Knowledge-based trivia challenges offering token earnings."),
  (100, "Games Rewards", "Self-Earning Activities", "Skill-based casual game tournaments with reward points."),
  (101, "Lead Generation Commission", "Self-Earning Activities", "Performance payouts for connecting verified business leads."),
  (102, "Services Cashbacks", "Self-Earning Activities", "Guaranteed cashback rebates on platform service spend."),
  (103, "All Services Access", "Self-Earning Activities", "Universal access tier enabling multi-vertical participation."),
  (104, "Daily Login Rewards", "Self-Earning Activities", "Streak-based engagement points for daily app utilization."),
  (105, "Daily Challenges", "Self-Earning Activities", "Gamified daily tasks providing bonus wallet credits."),
  (106, "News Rewards", "Self-Earning Activities", "Incentivized daily reading of verified regional news."),
  (107, "Chatting Rewards", "Self-Earning Activities", "Engagement incentives for community forum moderation."),
  (108, "Business Opportunities", "Self-Earning Activities", "Micro-dealership and partner franchise leads."),
  (109, "Freelance Income Activities", "Self-Earning Activities", "Micro-tasks, data tagging, and content moderation tasks."),
  (110, "Spin Wheel Rewards", "Self-Earning Activities", "Daily gamified reward wheel for consumer discounts."),
  (111, "Annual Rewards", "Self-Earning Activities", "Annual cumulative loyalty payouts for active community leaders."),

  # 112-126: Referral & Network Programs
  (112, "Referral Commission", "Referral & Network Programs", "Direct bonus for inviting verified active platform users."),
  (113, "Subscription Commission", "Referral & Network Programs", "Commissions earned when network members purchase plans."),
  (114, "Welcome Bonus Reward", "Referral & Network Programs", "Initial onboarding credit grant for verified registrations."),
  (115, "Royalty Reward", "Referral & Network Programs", "Perpetual small percentage override on network transaction volume."),
  (116, "Achievement Awards", "Referral & Network Programs", "Physical badges and financial gifts for network milestones."),
  (117, "Zyngrammer Life System", "Referral & Network Programs", "Comprehensive community growth and recognition matrix."),
  (118, "Internal Loan Opportunity", "Referral & Network Programs", "Micro-credit facilities for active franchise and partner nodes."),
  (119, "Promoter Benefits", "Referral & Network Programs", "Exclusive collateral, priority support, and marketing budget."),
  (120, "Service-Level Commissions", "Referral & Network Programs", "Category-specific commission overrides on services consumed."),
  (121, "Leadership Remuneration", "Referral & Network Programs", "Monthly executive compensation for certified area directors."),
  (122, "Franchise Commissions", "Referral & Network Programs", "Territorial overrides (Point, Center, Hub, Command)."),
  (123, "Business Onboarding Commissions", "Referral & Network Programs", "Bounties paid for successfully onboarding commercial sellers."),
  (124, "Working Bonus", "Referral & Network Programs", "Operational bonuses linked to verified daily team activity."),
  (125, "Super Working Bonus", "Referral & Network Programs", "Accelerated incentive tier for high-velocity teams."),
  (126, "Insurance Protection", "Referral & Network Programs", "Group life and health cover subsidies for top-tier leaders."),

  # 127-136: Working Bonus Pools
  (127, "Power Pool", "Working Bonus Pools", "Base operational pool rewarding consistent team production."),
  (128, "Growth Pool", "Working Bonus Pools", "Quarterly growth incentive pool for expanding franchise zones."),
  (129, "Success Pool", "Working Bonus Pools", "Performance pool unlocked upon achieving milestone targets."),
  (130, "Dynamic Pool", "Working Bonus Pools", "Real-time weighted pool distributed on active volume."),
  (131, "Leadership Pool", "Working Bonus Pools", "Executive pool shared among certified regional commands."),
  (132, "Elite Pool", "Working Bonus Pools", "Top-tier national operational dividend pool."),
  (133, "Infinity Pool", "Working Bonus Pools", "Continuous depth override pool for massive network expansion."),
  (134, "Royal Pool", "Working Bonus Pools", "Premier lifetime prestige pool for founding franchise directors."),
  (135, "Super Working Bonus Pool 2x2", "Working Bonus Pools", "Cyclic 2x2 matrix distribution system."),
  (136, "Working Bonus Level Tracking", "Working Bonus Pools", "Real-time visual tracking of pool eligibility and progress."),

  # 137-146: Business Segment Pools
  (137, "Business Super Autopool", "Business Segment Pools", "Automated system-wide business onboarding revenue pool."),
  (138, "Business Elite Autopool", "Business Segment Pools", "High-value enterprise merchant onboarding dividend pool."),
  (139, "Business Account Registration", "Business Segment Pools", "Dedicated registration workflow for enterprise entities."),
  (140, "Business Pool Entry", "Business Segment Pools", "Criteria and qualification verification for business pool access."),
  (141, "Business Pool Placement", "Business Segment Pools", "Algorithmic placement within the automated business pool matrix."),
  (142, "Business Pool Commissions", "Business Segment Pools", "Ledger settlement of business pool earnings."),
  (143, "Marketing Fund Pool", "Business Segment Pools", "Dedicated reserves for local digital ads and offline branding."),
  (144, "Business Segment Tracking", "Business Segment Pools", "Analytics dashboard monitoring enterprise cohort performance."),
  (145, "Business Network Building", "Business Segment Pools", "B2B referral networking and supplier matchmaking."),
  (146, "Business Pool Upgrade", "Business Segment Pools", "Tier progression mechanisms for high-performing corporate partners."),

  # 147-158: Reward & Achievement Systems
  (147, "Milestone Tracking", "Reward & Achievement Systems", "System tracking of personal and business performance metrics."),
  (148, "Achievement Milestones", "Reward & Achievement Systems", "Defined volume benchmarks triggering rank progressions."),
  (149, "Achievement Awards Catalogue", "Reward & Achievement Systems", "Curated showcase of redeemable physical and digital prizes."),
  (150, "Subscription-Tier Rewards", "Reward & Achievement Systems", "Enhanced benefits correlated with active plan tiers."),
  (151, "Direct Referral Targets", "Reward & Achievement Systems", "Milestone goals for direct customer acquisition."),
  (152, "Indirect Referral Targets", "Reward & Achievement Systems", "Team-level acquisition goals for secondary network growth."),
  (153, "Performance Recognition", "Reward & Achievement Systems", "Public leaderboard rankings and executive felicitation."),
  (154, "Physical Rewards", "Reward & Achievement Systems", "Electronics, vehicles, and luxury gifts for top performers."),
  (155, "Subscription Refund Reward", "Reward & Achievement Systems", "Full plan fee refunds upon hitting designated milestone targets."),
  (156, "Insurance Reward", "Reward & Achievement Systems", "Complimentary insurance policies awarded for tier achievement."),
  (157, "Mixed Reward", "Reward & Achievement Systems", "Blended payouts featuring cash, credits, and physical assets."),
  (158, "Leadership Level Recognition", "Reward & Achievement Systems", "National stage recognition ceremonies and trophies."),

  # 159-168: Subscription Services
  (159, "Free Plan", "Subscription Services", "Standard zero-cost tier providing core social and consumer access."),
  (160, "Basic Plan", "Subscription Services", "Entry plan providing foundational discount vouchers and wallet perks."),
  (161, "Premium Plan", "Subscription Services", "Mid-tier plan offering lower service fees and enhanced cashback."),
  (162, "Advance Plan", "Subscription Services", "Advanced plan with priority customer support and delivery discounts."),
  (163, "Ultimate Plan", "Subscription Services", "Comprehensive consumer plan with zero delivery charges and high cashback."),
  (164, "Pro Plan", "Subscription Services", "Professional plan for freelancers and small shopkeepers."),
  (165, "10K Elite Plan", "Subscription Services", "Flagship institutional plan with dedicated account manager and maximal overrides."),
  (166, "Subscription Management", "Subscription Services", "Self-service renewal, auto-debit, and upgrade dashboard."),
  (167, "Subscription Benefits", "Subscription Services", "Comprehensive breakdown of entitlements per tier."),
  (168, "Subscription Discounts", "Subscription Services", "Member-exclusive discounts across merchant network."),

  # 169-178: Life Achievement & Recognition
  (169, "Lifetime Rank System", "Life Achievement & Recognition", "Nine-tier progressive lifetime status architecture."),
  (170, "Starter Rank", "Life Achievement & Recognition", "Rank 1: Completed profile verification and first transaction."),
  (171, "Rising Rank", "Life Achievement & Recognition", "Rank 2: Onboarded first cohort of active users."),
  (172, "Builder Rank", "Life Achievement & Recognition", "Rank 3: Established active Point or community group."),
  (173, "Achiever Rank", "Life Achievement & Recognition", "Rank 4: Consistent monthly transaction milestone achievement."),
  (174, "Leader Rank", "Life Achievement & Recognition", "Rank 5: Directing multiple local franchise points."),
  (175, "Star Rank", "Life Achievement & Recognition", "Rank 6: Proven municipal leadership and high customer volume."),
  (176, "Champion Rank", "Life Achievement & Recognition", "Rank 7: District-level management and Hub governance."),
  (177, "Elite Rank", "Life Achievement & Recognition", "Rank 8: Regional command leadership with exemplary volume."),
  (178, "Master Rank", "Life Achievement & Recognition", "Rank 9: National advisory council member and platform pillar."),

  # 179-186: Investment & Business Participation
  (179, "SAFE Investment", "Investment & Business Participation", "Simple Agreement for Future Equity participation frameworks."),
  (180, "Approved Business Investment", "Investment & Business Participation", "Vetted capital allocation opportunities in local ventures."),
  (181, "Future Equity Participation", "Investment & Business Participation", "Options for franchise leaders to earn platform stock warrants."),
  (182, "Profit Share Option", "Investment & Business Participation", "Annual profit-sharing dividends based on regional territory growth."),
  (183, "Business Category Investment", "Investment & Business Participation", "Sector-specific infrastructure funding programs."),
  (184, "Investment Referral Commission", "Investment & Business Participation", "Advisory fee for introducing institutional co-investors."),
  (185, "Investment Holding Management", "Investment & Business Participation", "Portfolio tracking of owned platform equity and holdings."),
  (186, "Investment Status Tracking", "Investment & Business Participation", "Real-time updates on valuation and dividend disbursements."),

  # 187-201: Technology & Trust
  (187, "AI-Enabled Services", "Technology & Trust", "Intelligent workflow automation across all 278 services."),
  (188, "AI Workflow Support", "Technology & Trust", "Automated customer journey optimization and ticketing."),
  (189, "Automation Support", "Technology & Trust", "Backend RPA scripts streamlining reconciliation and billing."),
  (190, "Enterprise API", "Technology & Trust", "Secure REST APIs for external ERP and billing integration."),
  (191, "Integration Hub", "Technology & Trust", "Webhook management and third-party connector ecosystem."),
  (192, "Digital Registration", "Technology & Trust", "Zero-friction biometric and OTP user onboarding flow."),
  (193, "Email Verification", "Technology & Trust", "Cryptographic email token validation and bounce protection."),
  (194, "Phone Verification", "Technology & Trust", "Telecom SIM-based OTP authentication."),
  (195, "Community Guidelines", "Technology & Trust", "Enforced digital etiquette and safety rules."),
  (196, "Identity Verification", "Technology & Trust", "Government ID matching for financial compliance."),
  (197, "KYC Information", "Technology & Trust", "Encrypted Know-Your-Customer data repository."),
  (198, "Consent Management", "Technology & Trust", "Granular user consent tracking for GDPR/DPDP compliance."),
  (199, "Data Security", "Technology & Trust", "AES-256 at-rest and TLS 1.3 in-transit encryption standards."),
  (200, "Account Security", "Technology & Trust", "Multi-factor authentication (MFA) and device binding."),
  (201, "Fraud Monitoring", "Technology & Trust", "Real-time heuristic and anomaly detection against velocity spikes."),

  # 202-211: Community & Social Impact
  (202, "Community Engagement", "Community & Social Impact", "Grassroots outreach programs and community workshops."),
  (203, "Community Discussions", "Community & Social Impact", "Moderated public forums solving local civic and economic issues."),
  (204, "Community Events", "Community & Social Impact", "Offline cultural festivals and entrepreneurial meetups."),
  (205, "Peer Support", "Community & Social Impact", "Mutual aid networks and emergency community funds."),
  (206, "Volunteer Connections", "Community & Social Impact", "Matching volunteers with verified NGOs and civic projects."),
  (207, "Zyngram Foundation", "Community & Social Impact", "Philanthropic arm funding education and healthcare access."),
  (208, "Education Support Programs", "Community & Social Impact", "Scholarship distributions and digital literacy drives."),
  (209, "Healthcare Support Programs", "Community & Social Impact", "Free medical checkup camps in rural Point territories."),
  (210, "Community Development", "Community & Social Impact", "Infrastructure matching funds for local village improvements."),
  (211, "Social Impact Activities", "Community & Social Impact", "Tree plantation, clean energy, and sanitation initiatives."),

  # 212-223: Marketing & Business Growth
  (212, "Digital Marketing", "Marketing & Business Growth", "Targeted local social advertising and sponsored posts."),
  (213, "Business Visibility", "Marketing & Business Growth", "Enhanced map placement and featured merchant tags."),
  (214, "Lead Generation", "Marketing & Business Growth", "High-intent customer inquiry routing to local merchants."),
  (215, "Advertising Opportunities", "Marketing & Business Growth", "In-app banner ads, interstitial placements, and push notifications."),
  (216, "Campaign Promotion", "Marketing & Business Growth", "Co-funded festive and seasonal promotional blitzes."),
  (217, "Local Business Promotion", "Marketing & Business Growth", "Hyperlocal flyer distribution and targeted geo-fenced promotions."),
  (218, "Customer Acquisition", "Marketing & Business Growth", "Performance-based user onboarding marketing kits."),
  (219, "Referral Marketing", "Marketing & Business Growth", "Structured viral referral toolkits for merchants."),
  (220, "Partner Discovery", "Marketing & Business Growth", "B2B vendor discovery and supplier contract matchmaking."),
  (221, "Franchise Promotion", "Marketing & Business Growth", "Marketing materials for expanding Point and Center footprints."),
  (222, "Business Growth Support", "Marketing & Business Growth", "Business health audits and advisory services for SMEs."),
  (223, "Business Analytics", "Marketing & Business Growth", "Deep operational dashboards tracking cohort retention and sales."),

  # 224-235: Local & Professional Services
  (224, "Professional Services", "Local & Professional Services", "Directory of certified accountants, consultants, and lawyers."),
  (225, "Consulting Services", "Local & Professional Services", "Business strategy, compliance, and growth consulting."),
  (226, "Accounting Services", "Local & Professional Services", "Bookkeeping, GST filing, and tax advisory for merchants."),
  (227, "Legal Services", "Local & Professional Services", "Contract drafting, trademark filing, and legal dispute support."),
  (228, "Design Services", "Local & Professional Services", "Branding, logo creation, and UI/UX graphic design."),
  (229, "IT Support Services", "Local & Professional Services", "Computer repair, network configuration, and IT helpdesk."),
  (230, "Digital Setup Services", "Local & Professional Services", "Hardware POS and digital billing machine installation."),
  (231, "Repair Services", "Local & Professional Services", "Appliance, smartphone, and electrical equipment repair."),
  (232, "Maintenance Services", "Local & Professional Services", "Routine residential and commercial facility maintenance."),
  (233, "Cleaning Services", "Local & Professional Services", "Deep home cleaning, office sanitation, and pest control."),
  (234, "Beauty & Wellness Services", "Local & Professional Services", "Salon-at-home, spa, and grooming appointments."),
  (235, "Training Services", "Local & Professional Services", "On-site vocational skills and customer service training."),

  # 236-245: Finance & Support Services
  (236, "Financial Service Discovery", "Finance & Support Services", "Comparison portal for banking products and savings tools."),
  (237, "Insurance Services", "Finance & Support Services", "General, motor, health, and crop micro-insurance policies."),
  (238, "Loan Information", "Finance & Support Services", "Transparent rate comparison for personal and business loans."),
  (239, "Payment Support", "Finance & Support Services", "Transaction dispute resolution and refund escalation."),
  (240, "Reward Support", "Finance & Support Services", "Inquiry desk for missing cashback points and reward vouchers."),
  (241, "Wallet Support", "Finance & Support Services", "Security helpdesk for wallet pin resets and fraud freezes."),
  (242, "Financial Education", "Finance & Support Services", "Literacy modules on budgeting, credit health, and investments."),
  (243, "Business Finance Support", "Finance & Support Services", "Working capital lines and invoice discounting for retailers."),
  (244, "Subscription Payment Support", "Finance & Support Services", "Assistance with plan renewals and recurring billing."),
  (245, "Transaction Support", "Finance & Support Services", "Real-time payment tracking and bank UTR reconciliation."),

  # 246-251: Travel & Hospitality Ecosystem
  (246, "Travel Booking", "Travel & Hospitality Ecosystem", "Ticketing for interstate flights, trains, and luxury coaches."),
  (247, "Hotel Discovery", "Travel & Hospitality Ecosystem", "Verified hotel, resort, and budget lodge directory."),
  (248, "Restaurant Discovery", "Travel & Hospitality Ecosystem", "Curated dining guides, table bookings, and food menus."),
  (249, "Event Venue Discovery", "Travel & Hospitality Ecosystem", "Banquet hall, conference center, and party venue booking."),
  (250, "Tour Services", "Travel & Hospitality Ecosystem", "Guided heritage, nature, and adventure holiday packages."),
  (251, "Local Experience Discovery", "Travel & Hospitality Ecosystem", "Authentic regional culinary, craft, and cultural tours."),

  # 252-257: Transport & Delivery Ecosystem
  (252, "Ride Booking", "Transport & Delivery Ecosystem", "Instant city cab and auto-rickshaw hailing."),
  (253, "Delivery Tracking", "Transport & Delivery Ecosystem", "Live GPS telemetry tracking for all parcel movements."),
  (254, "Local Logistics", "Transport & Delivery Ecosystem", "Inter-hub truck freight and bulk goods movement."),
  (255, "Courier Services", "Transport & Delivery Ecosystem", "Nationwide express document and parcel courier delivery."),
  (256, "Fleet Services", "Transport & Delivery Ecosystem", "Commercial vehicle leasing and driver management systems."),
  (257, "Driver Opportunities", "Transport & Delivery Ecosystem", "Driver onboarding and earnings maximization portal."),

  # 258-263: Business Networks & Partnerships
  (258, "Business Communities", "Business Networks & Partnerships", "Cross-sector chambers of commerce and trade alliances."),
  (259, "SME Communities", "Business Networks & Partnerships", "Small and medium enterprise collaboration networks."),
  (260, "Startup Communities", "Business Networks & Partnerships", "Incubator circles, pitch meetups, and investor matchmaking."),
  (261, "Employer Communities", "Business Networks & Partnerships", "HR and recruitment director best-practice forums."),
  (262, "Franchise Communities", "Business Networks & Partnerships", "Peer exchange forums for Point, Center, and Hub directors."),
  (263, "Partner Networks", "Business Networks & Partnerships", "Strategic alliances between service aggregators and brands."),

  # 264-273: User Engagement & Retention
  (264, "Welcome Journey", "User Engagement & Retention", "Personalized guided tour for newly registered users."),
  (265, "First Activity Guidance", "User Engagement & Retention", "Interactive checklist prompting the first service consumption."),
  (266, "Daily Engagement", "User Engagement & Retention", "Personalized daily news, offers, and community highlights."),
  (267, "Achievement Progress", "User Engagement & Retention", "Visual progress meters towards the next lifetime rank."),
  (268, "Personalized Suggestions", "User Engagement & Retention", "AI-driven next-best-service recommendations."),
  (269, "Relevant Notifications", "User Engagement & Retention", "Context-aware alerts tailored to user preferences."),
  (270, "User Feedback", "User Engagement & Retention", "In-app suggestion box and feature request voting."),
  (271, "Customer Support", "User Engagement & Retention", "24/7 ticketing and live customer resolution desk."),
  (272, "Help & FAQs", "User Engagement & Retention", "Self-service knowledge base of answers to common questions."),
  (273, "Community Participation", "User Engagement & Retention", "Badges and rewards for active civic forum contributors."),

  # 274-278: Digital Economy Utilities
  (274, "Digital Account", "Digital Economy Utilities", "Unified multi-currency and digital asset account dashboard."),
  (275, "Profile Management", "Digital Economy Utilities", "Privacy settings, notification toggles, and security keys."),
  (276, "Service Search", "Digital Economy Utilities", "Instant global search spanning all 278 catalog categories."),
  (277, "Service Filters", "Digital Economy Utilities", "Faceted filtering by category, price, location, and rating."),
  (278, "Saved Services", "Digital Economy Utilities", "Bookmarked favorite services and repeat-order templates.")
]

# Generate Markdown Document
md_lines = [
    "# KB003: Zyngram Approved Services & 278-Service Ecosystem Taxonomy",
    "",
    "- **Document ID**: KB003",
    "- **Title**: Zyngram Approved Service Categories, Core Verticals & Complete 278-Service Taxonomy",
    "- **Category**: Services",
    "- **Version**: Version 2.0",
    "- **Status**: APPROVED",
    "- **Source**: Zyngram 278 Service Categories Master Analysis & Platform Operations 2026",
    "",
    "---",
    "",
    "## 1. Complete 278 Service Categories Overview",
    "Zyngram operates an expansive, officially approved catalog of **278 service categories** organized across 26 distinct industry verticals. Each service is fully integrated into the Zyngram platform, supporting consumer (B2C), business (B2B), and community (C2C) interactions with automated franchise mapping, multi-level commission attribution, and digital wallet settlements.",
    ""
]

# Group by Vertical
from collections import defaultdict
verticals = defaultdict(list)
for item in SERVICES_DATA:
    verticals[item[2]].append(item)

sec_num = 2
for vert, items in verticals.items():
    md_lines.append(f"## {sec_num}. Vertical: {vert} (Services {items[0][0]} to {items[-1][0]})")
    md_lines.append(f"The **{vert}** vertical encompasses {len(items)} approved service categories:")
    for num, name, _, desc in items:
        md_lines.append(f"- **#{num} {name}**: {desc}")
    md_lines.append("")
    sec_num += 1

# Add Core Deep-Dives
md_lines.extend([
    f"## {sec_num}. Core Service Deep-Dive: Mobile Recharge & Utilities",
    "Mobile Recharge represents a foundational high-frequency transaction on Zyngram. Supported transaction types include Prepaid Top-ups, Data Add-on Packs, Roaming Bundles, and Postpaid Bill Settlement across all major telecom operators (Airtel, Reliance Jio, Vodafone Idea / Vi, BSNL, and MTNL).",
    "The order lifecycle follows: `INITIATED → VALIDATED → PROCESSING → CONFIRMED/SUCCESS (or FAILED/REFUNDED)`, secured by client-generated UUID idempotency keys to prevent accidental double-charging and duplicate commission disbursement.",
    "",
    f"## {sec_num+1}. Cross-Service Ecosystem Journeys",
    "The 278 services are structured to facilitate cross-service synergy:",
    "- **Ecosystem Journey 1**: A user completes a Mobile Recharge (#44), earns Wallet Rewards (#33), joins a local Community Group (#7), and orders Groceries (#40) delivered by local Point Home Delivery (#43).",
    "- **Ecosystem Journey 2**: A job seeker builds a Candidate Profile (#76), discovers Skill Development courses (#54), matches with Freelance Work Opportunities (#80), and receives payouts into their Zyngram Wallet (#28)."
])

content = "\n".join(md_lines)

with open("knowledge_base/KB003_zyngram_services_catalogue.md", "w", encoding="utf-8") as f:
    f.write(content)

with open("knowledge_base/KB003_zyngram_services_catalogue.txt", "w", encoding="utf-8") as f:
    f.write(content)

print(f"Generated KB003 with all {len(SERVICES_DATA)} services across {len(verticals)} verticals!")
