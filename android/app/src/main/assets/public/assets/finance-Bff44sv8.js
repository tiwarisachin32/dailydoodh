// src/i18n/locales/te-IN/finance.ts
var financeTe = {
	invoices: {
		eligibility: {
			READY: "బిల్లుకు సిద్ధం",
			ALREADY_INVOICED: "బిల్లు అయింది",
			SUPPLEMENTAL_CANDIDATE: "అదనపు బిల్లు సిద్ధం",
			BLOCKED_PENDING: "ఆపబడింది (పెండింగ్ అంశాలు)",
			BLOCKED_UNRESOLVED_RATE: "ఆపబడింది (ధర లేదు)",
			DEFAULT: "బిల్ చేయదగిన డెలివరీలు లేవు"
		},
		periodStatus: {
			OPEN: "తెరిచి ఉంది",
			CLOSED: "మూసివేయబడింది"
		},
		jobStatus: {
			PENDING: "పెండింగ్",
			RUNNING: "నడుస్తోంది",
			COMPLETED: "పూర్తయింది",
			PARTIAL: "పాక్షికం",
			FAILED: "విఫలమైంది"
		},
		jobItemStatus: {
			GENERATED: "రూపొందించబడింది",
			ALREADY_GENERATED: "ఇప్పటికే బిల్ అయింది",
			SKIPPED: "దాటవేయబడింది",
			FAILED: "విఫలమైంది",
			BLOCKED: "ఆపబడింది"
		},
		invoiceStatus: {
			POSTED: "పోస్ట్ చేయబడింది",
			VOIDED: "రద్దు (వాయిడ్)",
			DRAFT: "డ్రాఫ్ట్"
		},
		paymentStatus: {
			PAID: "చెల్లించబడింది",
			PARTIALLY_PAID: "పాక్షిక చెల్లింపు",
			UNPAID: "చెల్లించలేదు",
			VOIDED: "రద్దు (వాయిడ్)"
		},
		allocationStatus: {
			ACTIVE: "సక్రియం",
			REVERSED: "తిప్పబడింది",
			UNALLOCATED: "కేటాయించబడలేదు"
		},
		creditSourceType: {
			PAYMENT: "చెల్లింపు",
			ADVANCE_CREDIT: "అడ్వాన్స్ క్రెడిట్",
			OPENING_ADVANCE: "ప్రారంభ అడ్వాన్స్",
			CREDIT_ADJUSTMENT: "క్రెడిట్ సర్దుబాటు"
		},
		monthly: {
			pageTitle: "నెలవారీ బిల్లులు & ఇన్‌వాయిస్‌లు",
			controls: {
				billingMonthLabel: "బిల్లింగ్ నెల (IST క్యాలెండర్ నెల)",
				dateRangeSummary: "{{start}} నుండి {{end}} వరకు ({{days}} రోజులు)",
				periodStatusPrefix: "కాలం {{status}}",
				monthCompleted: "పూర్తయిన నెల (పోస్టింగ్ అనుమతించబడింది)",
				monthInProgress: "కొనసాగుతున్న నెల (ప్రివ్యూ మాత్రమే)",
				exportCsv: "CSV ఎగుమతి చేయండి",
				bulkGenerateDisabledTitle: "క్యాలెండర్ నెల పూర్తయిన తర్వాత బల్క్ బిల్లు రూపొందించడం ప్రారంభమవుతుంది.",
				bulkGenerateEnabledTitle: "బ్యాచ్‌లో నెలవారీ బిల్లులు రూపొందించండి",
				bulkGenerate: "బల్క్ బిల్లులు రూపొందించండి",
				closePeriod: "కాలాన్ని మూసివేయండి",
				reopenPeriod: "కాలాన్ని మళ్ళీ తెరవండి"
			},
			simplified: {
				guidedTitle: "నెలవారీ బిల్లింగ్ వర్క్‌ఫ్లో",
				guidedSubtitle: "అర్హులైన కస్టమర్లను ప్రివ్యూ చేయడానికి, అడ్డంకులను పరిష్కరించడానికి మరియు నెలవారీ బిల్లులు రూపొందించడానికి 3 దశలను అనుసరించండి.",
				step1Title: "1. బిల్లింగ్ నెల ఎంచుకోండి",
				step2Title: "2. అర్హులైన కస్టమర్లు & మొత్తాలను ప్రివ్యూ చేయండి",
				step3Title: "3. బిల్లు రూపొందించడాన్ని నిర్ధారించండి",
				step3Helper: "బిల్లులు మూల డెలివరీలకు లాక్ చేయబడతాయి మరియు ఖచ్చితమైన పైసల గణనను ఉపయోగిస్తాయి.",
				previewEligibleBtn: "అర్హులైన కస్టమర్లను సమీక్షించండి",
				periodClosedNote: "ఈ బిల్లింగ్ కాలం మూసివేయబడింది.",
				readOnlyNote: "చదవడానికి మాత్రమే సబ్‌స్క్రిప్షన్ మోడ్.",
				blockersTitle: "బిల్లింగ్ అడ్డంకులకు శ్రద్ధ అవసరం",
				showBlockedPendingBtn: "పెండింగ్ అంశాలు చూడండి ({{count}})",
				showBlockedRateBtn: "ధర లేనివి చూడండి ({{count}})",
				blockersBreakdown: "{{pending}} పెండింగ్ డెలివరీ అంశాలు · {{missingRate}} అంశాలకు ఉత్పత్తి ధర లేదు",
				advancedPeriodShow: "మరిన్ని బిల్లింగ్ టూల్స్",
				advancedPeriodHide: "అదనపు టూల్స్ దాచండి",
				readinessShow: "కస్టమర్ జాబితాను చూడండి ({{count}})",
				readinessHide: "కస్టమర్ జాబితాను దాచండి",
				readinessCompactMeta: "{{ready}} సిద్ధం · {{billed}} బిల్ అయింది · {{blocked}} బ్లాక్ అయింది",
				bulkDownloadShow: "బల్క్ PDF / ZIP డౌన్‌లోడ్",
				bulkDownloadHide: "బల్క్ డౌన్‌లోడ్ దాచండి"
			},
			feedback: {
				periodClosed: "బిల్లింగ్ కాలం {{month}} శుభ్రంగా మూసివేయబడింది.",
				periodCloseError: "బిల్లింగ్ కాలాన్ని మూసివేయడం సాధ్యం కాలేదు.",
				periodReopened: "బిల్లింగ్ కాలం {{month}} మళ్ళీ తెరవబడింది.",
				periodReopenError: "బిల్లింగ్ కాలాన్ని మళ్ళీ తెరవడం సాధ్యం కాలేదు.",
				batchRetried: "బ్యాచ్ {{jobNumber}} మళ్ళీ ప్రయత్నించబడింది: {{generated}} రూపొందించబడ్డాయి, {{failed}} విఫలమయ్యాయి.",
				batchRetryError: "బల్క్ బిల్లింగ్ పనిని మళ్ళీ ప్రయత్నించడం సాధ్యం కాలేదు.",
				pdfDownloadError: "నెలవారీ బిల్లు PDF డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు."
			},
			summary: {
				loading: "{{month}} బిల్లింగ్ సారాంశం లోడ్ అవుతోంది...",
				loadError: "నెలవారీ బిల్లింగ్ సారాంశం లోడ్ చేయడం సాధ్యం కాలేదు.",
				kpi: {
					readyToBill: "బిల్లుకు సిద్ధం",
					supplementalCount: "{{count}} అదనపు",
					postedBills: "పోస్ట్ చేసిన బిల్లులు",
					customersBilled: "{{count}} కస్టమర్లకు బిల్లు అయింది",
					blockedItems: "ఆపబడిన అంశాలు",
					blockedBreakdown: "{{pending}} పెండింగ్ · {{missing}} ధరలు లేవు",
					unbilledDelivered: "బిల్ కాని డెలివరీలు",
					preCutoverExcl: "{{count}} కట్‌ఓవర్ పూర్వం మినహా",
					totalBilled: "మొత్తం బిల్ విలువ",
					postedBillsSub: "{{month}} పోస్ట్ చేసిన బిల్లులు"
				},
				completenessError: "నెలవారీ డెలివరీ పూర్తిస్థాయిని ధృవీకరించడం సాధ్యం కాలేదు.",
				missingTitle: "{{month}} లో {{count}} ఆశించిన డెలివరీ నమోదులు లేవు ({{date}} వరకు తనిఖీ చేయబడింది)",
				reconcileDeliveriesLink: "రోజువారీ డెలివరీలను సరిపోల్చండి",
				missingBodyPrefix: "తప్పిపోయిన తేదీలు రూపొందించబడే వరకు లేదా నిలిపివేయబడే వరకు ప్రభావిత కస్టమర్లకు నెలవారీ బిల్లులు మరియు కాలం మూసివేత ఆపబడతాయి:",
				missingMoreSuffix: " +{{count}} మరిన్ని"
			},
			readiness: {
				title: "కస్టమర్ బిల్లింగ్ సిద్ధత ({{month}})",
				subtitle: "బిల్లులు పోస్ట్ చేయడానికి లేదా అదనపు బిల్లులు సృష్టించడానికి ముందు క్యాలెండర్ నెల వారీ మొత్తాలను ప్రివ్యూ చేయండి.",
				searchPlaceholder: "కస్టమర్‌ను శోధించండి...",
				filters: {
					ALL: "అన్ని స్థితులు",
					READY: "బిల్లుకు సిద్ధం",
					SUPPLEMENTAL_CANDIDATE: "అదనపు బిల్లు సిద్ధం",
					ALREADY_INVOICED: "ఇప్పటికే బిల్లు అయింది",
					BLOCKED_PENDING: "పెండింగ్ కారణంగా ఆపబడింది",
					BLOCKED_UNRESOLVED_RATE: "ధర లేనందున ఆపబడింది"
				},
				loading: "నెల బిల్లింగ్ సిద్ధతను తనిఖీ చేస్తోంది",
				loadError: "బిల్లింగ్ సిద్ధతను లోడ్ చేయడం సాధ్యం కాలేదు.",
				emptyTitle: "ఈ నెలకు సరిపోయే కస్టమర్ కార్యకలాపం లేదు",
				emptyDescription: "మీ శోధనను క్లియర్ చేయండి లేదా మరొక బిల్లింగ్ నెలను ఎంచుకోండి.",
				table: {
					customer: "కస్టమర్",
					status: "స్థితి",
					deliveredBlocked: "డెలివరీ / ఆపబడినవి",
					unbilledValue: "బిల్ కాని విలువ",
					regularBill: "సాధారణ బిల్లు",
					actions: "చర్యలు"
				},
				preCutoverRow: "{{count}} కట్‌ఓవర్ పూర్వం మినహా",
				unbilledRow: "{{count}} బిల్ కానివి",
				blockedRow: "{{pending}} పెండింగ్ · {{noRate}} ధర లేదు",
				viewBill: "బిల్లు చూడండి",
				suppSuffix: "+{{count}} అదనపు",
				previewBill: "ప్రివ్యూ / బిల్లు",
				preview: "ప్రివ్యూ",
				pdfBtn: "PDF",
				saveBtn: "సేవ్",
				savingBtn: "...",
				downloadPdfAria: "{{target}} కోసం PDF డౌన్‌లోడ్ చేయండి",
				shareTitleHint: "{{target}} షేర్ చేయండి",
				shareWhatsappAria: "{{target}} ను WhatsApp లో షేర్ చేయండి",
				whatsappBtn: "WhatsApp",
				supplementalBtn: "అదనపు బిల్లు"
			},
			bulkJobs: {
				loadError: "బల్క్ బిల్లింగ్ రన్‌లను లోడ్ చేయడం సాధ్యం కాలేదు.",
				title: "బల్క్ బిల్లింగ్ రన్‌లు ({{month}})",
				stats: "ఎంచుకున్నవి {{selected}} · రూపొందించినవి {{generated}} · ఇప్పటికే బిల్ అయినవి {{already}} · దాటవేసినవి {{skipped}} · విఫలమైనవి {{failed}}",
				remainingSuffix: " · మిగిలినవి {{count}}",
				resumeBatch: "బ్యాచ్ కొనసాగించండి"
			},
			ledger: {
				title: "ఇన్‌వాయిస్‌ల ఖాతా",
				monthOnly: "{{month}} మాత్రమే",
				overdueOnly: "గడువు దాటినవి మాత్రమే",
				docStatus: {
					ALL: "అన్ని పత్ర స్థితులు",
					POSTED: "పోస్ట్ చేసినవి",
					VOIDED: "రద్దు చేసినవి"
				},
				paymentStatus: {
					ALL: "అన్ని చెల్లింపు స్థితులు",
					UNPAID: "చెల్లించలేదు",
					PARTIALLY_PAID: "పాక్షిక చెల్లింపు",
					PAID: "చెల్లించబడింది"
				},
				searchPlaceholder: "బిల్లు # లేదా కస్టమర్ శోధించండి...",
				loading: "బిల్లులు లోడ్ అవుతున్నాయి",
				loadError: "ఇన్‌వాయిస్‌ల ఖాతాను లోడ్ చేయడం సాధ్యం కాలేదు.",
				emptyTitle: "బిల్లులు ఏవీ కనుగొనబడలేదు",
				emptyDescription: "ఫిల్టర్లను మార్చండి లేదా పైన ఉన్న కస్టమర్ బిల్లింగ్ సిద్ధత నుండి నెలవారీ బిల్లులను రూపొందించండి.",
				bulkDownload: {
					selectedCount: "{{count}} ఎంచుకోబడ్డాయి",
					limitMeta: "(ఒక డౌన్‌లోడ్‌కు గరిష్టంగా {{limit}} · {{total}} సరిపోలాయి)",
					deselectPage: "పేజీ ఎంపిక తొలగించండి",
					selectPage: "పేజీని ఎంచుకోండి",
					selecting: "ఎంచుకుంటోంది...",
					selectFirstFiltered: "మొదటి {{limit}} ఫిల్టర్ చేసినవి ఎంచుకోండి",
					selectAllFiltered: "ఫిల్టర్ చేసినవన్నీ ఎంచుకోండి ({{total}})",
					generatingCombinedPdf: "కలిపిన PDF రూపొందుతోంది...",
					downloadCombinedPdf: "కలిపిన PDF డౌన్‌లోడ్ చేయండి",
					preparingZip: "ZIP సిద్ధమవుతోంది...",
					downloadZip: "ZIP డౌన్‌లోడ్ చేయండి (వ్యక్తిగత PDFలు)",
					limitWarning: "మీరు {{count}} బిల్లులను ఎంచుకున్నారు, ఇది ఒక్కో బ్యాచ్ గరిష్ట పరిమితి {{limit}} ను మించిపోయింది. బ్యాచ్‌లలో డౌన్‌లోడ్ చేయడానికి {{limit}} కు తగ్గించండి లేదా ఫిల్టర్లను తగ్గించండి.",
					trimToLimit: "{{limit}} కు తగ్గించండి",
					dismissMsgAria: "డౌన్‌లోడ్ సందేశాన్ని మూసివేయండి",
					noMatchingNotice: "ప్రస్తుత ఫిల్టర్లకు సరిపోయే బిల్లులు లేవు.",
					partialSelectedNotice: "సరిపోలిన {{total}} బిల్లులలో మొదటి {{selected}} ఎంచుకోబడ్డాయి (ఒక డౌన్‌లోడ్‌కు గరిష్టంగా {{limit}}). మిగిలిన వాటి కోసం ఫిల్టర్లను తగ్గించండి లేదా తదుపరి పేజీకి వెళ్ళండి.",
					allSelectedNotice: "సరిపోలిన {{count}} బిల్లు(లు) అన్నీ ఎంచుకోబడ్డాయి.",
					trimmedNotice: "ఎంపిక గరిష్ట {{limit}} బిల్లుల బ్యాచ్‌కు తగ్గించబడింది.",
					selectFilteredError: "ఫిల్టర్ చేసిన బిల్లులను ఎంచుకోవడం సాధ్యం కాలేదు.",
					downloadedSuccess: "{{filename}} డౌన్‌లోడ్ అయింది ({{count}} బిల్లు(లు)).",
					cancelledNotice: "బల్క్ బిల్లు డౌన్‌లోడ్ రద్దు చేయబడింది.",
					downloadError: "ఎంచుకున్న బిల్లులను డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు."
				},
				table: {
					selectPageAria: "ఈ పేజీలోని అన్ని బిల్లులను ఎంచుకోండి",
					billHash: "బిల్లు #",
					customer: "కస్టమర్",
					month: "నెల",
					dueDate: "గడువు తేదీ",
					total: "మొత్తం",
					remaining: "మిగిలినది",
					status: "స్థితి",
					actions: "చర్యలు",
					selectInvoiceAria: "{{customer}} కోసం బిల్లు {{bill}} ఎంచుకోండి",
					customerFallback: "కస్టమర్",
					supplementalType: "అదనపు బిల్లు",
					monthlyBillType: "నెలవారీ బిల్లు",
					daysOverdue: "{{days}} రోజులు ఆలస్యం",
					partialShort: "పాక్షికం",
					previewPdfBtn: "PDF ప్రివ్యూ",
					printAria: "A4 ప్రింట్ {{bill}}",
					printBtn: "ప్రింట్",
					dueMobile: "గడువు {{date}}",
					partialWithAmt: "పాక్షికం ({{amount}})",
					unpaidWithAmt: "చెల్లించలేదు ({{amount}})",
					openBill: "బిల్లు తెరవండి",
					pagination: "పేజీ {{page}} / {{totalPages}} ({{total}} బిల్లులు)",
					previous: "మునుపటి",
					next: "తరువాతి"
				}
			},
			closeModal: {
				title: "బిల్లింగ్ కాలాన్ని మూసివేయండి ({{month}})",
				descriptionPrefix: "మూసివేయడం వలన ఈ క్రింది నెలకు డెలివరీలు, ధరలు, బిల్లులు మరియు ఆర్థిక మార్పులు లాక్ చేయబడతాయి:",
				descriptionSuffix: "పెండింగ్ డెలివరీలు, తప్పిపోయిన ఆశించిన డెలివరీలు, అసంపూర్ణ బల్క్ బిల్లింగ్ పనులు, లేని ధరలు, బిల్ కాని డెలివరీలు లేదా ఆర్థిక సరిపోలిక లోపాలు మిగిలి ఉంటే ఇది సురక్షితంగా ఆగిపోతుంది.",
				notesLabel: "మూసివేత గమనికలు (ఐచ్ఛికం)",
				notesPlaceholder: "ఉదా., నెలవారీ ఖాతాలు ధృవీకరించబడి మూసివేయబడ్డాయి",
				confirmLabel: "{{month}} బిల్లింగ్ పూర్తయిందని మరియు మూసివేయడానికి సిద్ధంగా ఉందని నేను నిర్ధారిస్తున్నాను.",
				closing: "మూసివేస్తోంది...",
				submit: "కాలాన్ని మూసివేయండి"
			},
			reopenModal: {
				title: "బిల్లింగ్ కాలాన్ని మళ్ళీ తెరవండి ({{month}})",
				reasonLabel: "మళ్ళీ తెరవడానికి కారణం *",
				reasonPlaceholder: "ఉదా., ఆలస్యమైన కస్టమర్ డెలివరీ సవరణ అవసరం",
				reopening: "మళ్ళీ తెరుస్తోంది...",
				submit: "కాలాన్ని మళ్ళీ తెరవండి"
			}
		},
		detail: {
			pageTitleFallback: "నెలవారీ పాల బిల్లు",
			backToBills: "నెలవారీ బిల్లులకు తిరిగి వెళ్ళండి",
			previewPdf: "PDF ప్రివ్యూ",
			downloadPdf: "PDF డౌన్‌లోడ్",
			printA4: "A4 ప్రింట్",
			shareTitleHint: "{{bill}} షేర్ చేయండి",
			shareWhatsapp: "WhatsApp లో షేర్ చేయండి",
			reminderTitleHint: "చెల్లింపు రిమైండర్ · {{name}}",
			remindDue: "బకాయి గుర్తు చేయండి",
			recordPayment: "చెల్లింపు నమోదు చేయండి",
			supplementalBillBtn: "అదనపు బిల్లు ({{count}})",
			voidBillBtn: "బిల్లు రద్దు (వాయిడ్)",
			reissuing: "మళ్ళీ జారీ చేస్తోంది...",
			reissueReplacement: "ప్రత్యామ్నాయ బిల్లు జారీ చేయండి",
			loading: "బిల్లు వివరాలు లోడ్ అవుతున్నాయి",
			loadError: "బిల్లును లోడ్ చేయడం సాధ్యం కాలేదు.",
			voidError: "బిల్లును రద్దు చేయడం సాధ్యం కాలేదు.",
			reissueError: "ప్రత్యామ్నాయ బిల్లును జారీ చేయడం సాధ్యం కాలేదు.",
			pdfDownloadError: "నెలవారీ బిల్లు PDF డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు.",
			activeAllocationsNotePrefix: "గమనిక: ఈ బిల్లులో {{amount}} సక్రియ కేటాయింపులు ఉన్నాయి. ఈ బిల్లును రద్దు చేయడానికి ముందు సంబంధిత చెల్లింపు కేటాయింపు(ల)ను తీసివేయండి లేదా రివర్స్ చేయండి",
			openPaymentReceipt: "చెల్లింపు రసీదును తెరవండి",
			voidedBannerBadge: "రద్దు చేయబడిన బిల్లు",
			voidedByOwnerFallback: "దుకాణం యజమాని ద్వారా రద్దు చేయబడింది",
			supplementalMilkBill: "అదనపు పాల బిల్లు",
			monthlyMilkBill: "నెలవారీ పాల బిల్లు",
			draftVoided: "డ్రాఫ్ట్ / రద్దు చేయబడింది",
			monthMeta: "నెల: {{month}}",
			issueDueMeta: "జారీ: {{issue}} · గడువు: {{due}}",
			statusMeta: "స్థితి: {{status}}",
			billedTo: "బిల్లు గ్రహీత",
			deliverySummary: "డెలివరీ సారాంశం",
			daysVisits: "{{days}} డెలివరీ రోజు(లు) · {{visits}} సందర్శన(లు)",
			billedItemsCount: "{{count}} బిల్ చేయబడిన డెలివరీ అంశం(లు)",
			linesTable: {
				itemDescription: "అంశం / వివరణ",
				qty: "పరిమాణం",
				rate: "ధర",
				amount: "మొత్తం",
				deliveryItemsSub: "{{count}} డెలివరీ అంశం(లు)"
			},
			paymentInstructions: "చెల్లింపు సూచనలు",
			upiPrefix: "UPI: {{upiId}}",
			totals: {
				deliverySubtotal: "డెలివరీ ఉప-మొత్తం",
				additionalCharge: "అదనపు చార్జీ",
				discount: "రాయితీ (డిస్కౌంట్)",
				currentBillTotal: "ప్రస్తుత బిల్లు మొత్తం",
				previousUnpaidDues: "గత బకాయిలు (జారీ నాటికి)",
				advanceCreditApplied: "జారీ నాటికి వర్తించిన అడ్వాన్స్ క్రెడిట్",
				remainingBalance: "ఈ బిల్లుపై మిగిలిన నిల్వ"
			},
			linkedSupplemental: "అనుసంధానించబడిన అదనపు బిల్లులు",
			allocations: {
				title: "చెల్లింపు & క్రెడిట్ కేటాయింపులు ({{count}})",
				empty: "ఈ బిల్లుకు ఇంకా ఎటువంటి చెల్లింపులు లేదా క్రెడిట్ కేటాయింపులు వర్తించలేదు.",
				date: "తేదీ",
				source: "మూలం",
				amount: "మొత్తం",
				status: "స్థితి",
				paymentReceipt: "చెల్లింపు రసీదు"
			},
			sourceDeliveries: {
				title: "బిల్ చేయబడిన డెలివరీ అంశాలు ({{count}})",
				hideItems: "అంశాలను దాచండి",
				showAllItems: "అన్ని అంశాలను చూపండి",
				dateShift: "తేదీ / షిఫ్ట్",
				product: "ఉత్పత్తి",
				type: "రకం",
				deliveredQty: "డెలివరీ పరిమాణం",
				amount: "మొత్తం",
				extraOrder: "అదనపు ఆర్డర్",
				recurring: "నిరంతర"
			},
			auditTrail: "ఆర్థిక ఆడిట్ ట్రయల్",
			voidModal: {
				title: "బిల్లు రద్దు చేయండి ({{bill}})",
				description: "రద్దు చేయడం వల్ల లింక్ చేసిన డెలివరీలు అన్‌లాక్ అవుతాయి మరియు రివర్సింగ్ ఖాతా నమోదు అవుతుంది. ఆ వెంటనే మీరు ప్రత్యామ్నాయ బిల్లును జారీ చేయవచ్చు.",
				reasonLabel: "రద్దు కారణం *",
				reasonPlaceholder: "ఉదా., మర్చిపోయిన డిస్కౌంట్ లేదా తప్పు డెలివరీ పరిమాణం సరిదిద్దబడింది",
				confirmLabel: "ఈ నెలవారీ పాల బిల్లును రద్దు చేయడాన్ని నేను నిర్ధారిస్తున్నాను.",
				voiding: "రద్దు చేస్తోంది...",
				confirmVoid: "రద్దు నిర్ధారించండి"
			}
		},
		bulkModal: {
			title: "బల్క్ నెలవారీ బిల్లులు రూపొందించండి",
			subtitle: "ప్రతి కస్టమర్ బిల్లు విడివిడిగా సురక్షితంగా నమోదవుతుంది మరియు ఆపబడిన లేదా ఇప్పటికే బిల్ అయిన కస్టమర్‌ను దాటవేస్తుంది.",
			completedMonthLabel: "పూర్తయిన బిల్లింగ్ నెల",
			previewSummaryTitle: "{{month}} కోసం బిల్లింగ్ సిద్ధం",
			previewSummaryCounts: "{{eligible}} అర్హులైన కస్టమర్లు · {{blocked}} ఆపబడిన కస్టమర్లు సురక్షితంగా దాటవేయబడతారు",
			advancedFiltersToggle: "ఐచ్ఛిక గడువు తేదీ, రూట్/ఉద్యోగి ఫిల్టర్లు & కట్‌ఓవర్ సెట్టింగ్స్",
			dueDateLabel: "గడువు తేదీ (ఐచ్ఛికం)",
			filterRouteLabel: "రూట్ ద్వారా ఫిల్టర్ చేయండి (ఐచ్ఛికం)",
			allRoutes: "అన్ని రూట్లు",
			filterEmployeeLabel: "ఉద్యోగి ద్వారా ఫిల్టర్ చేయండి (ఐచ్ఛికం)",
			allEmployees: "అన్ని ఉద్యోగులు",
			includePreCutover: "ప్రారంభ నిల్వ కట్‌ఓవర్ తేదీకి ముందున్న డెలివరీలను కూడా చేర్చండి",
			generating: "బిల్లులు రూపొందుతున్నాయి...",
			runBulkBilling: "బల్క్ బిల్లింగ్ నడపండి",
			runError: "బల్క్ నెలవారీ బిల్లింగ్ నడపడం సాధ్యం కాలేదు.",
			retryError: "బ్యాచ్‌ను మళ్ళీ ప్రయత్నించడం సాధ్యం కాలేదు.",
			stats: {
				generated: "రూపొందినవి",
				alreadyBilled: "ఇప్పటికే బిల్ అయినవి",
				skipped: "దాటవేసినవి",
				failedBlocked: "విఫలం / ఆపబడినవి",
				remaining: "మిగిలినవి"
			},
			processing: "ప్రాసెస్ అవుతోంది...",
			resumeRemaining: "మిగిలినవి కొనసాగించండి ({{count}})",
			retryFailed: "విఫలమైన అంశాలను మళ్ళీ ప్రయత్నించండి",
			newBatch: "కొత్త బ్యాచ్"
		},
		previewModal: {
			supplementalTitle: "అదనపు బిల్లు — {{name}}",
			regularTitle: "నెలవారీ పాల బిల్లు ప్రివ్యూ — {{name}}",
			subtitle: "బిల్లింగ్ నెల: {{month}} · పోస్ట్ చేసే వరకు రీడ్-ఓన్లీ అంచనా",
			billingMonthLabel: "బిల్లింగ్ నెల",
			dueDateLabel: "గడువు తేదీ (ఐచ్ఛికం)",
			periodCoverage: "కాల పరిధి",
			coverageSummary: "{{days}} రోజులు · {{deliveredDays}} డెలివరీ రోజులు ({{visits}} సందర్శనలు)",
			loading: "బిల్లు ప్రివ్యూ గణిస్తోంది",
			loadError: "ప్రివ్యూను గణించడం సాధ్యం కాలేదు.",
			generateError: "బిల్లును రూపొందించడం సాధ్యం కాలేదు.",
			preCutoverError: "కట్‌ఓవర్ పూర్వ డెలివరీలను చేర్చడానికి ముందు డబుల్-బిల్లింగ్ రక్షణను నిర్ధారించి సంక్షిప్త కారణాన్ని ఇవ్వండి.",
			blockersError: "ఈ బిల్లును పోస్ట్ చేసే ముందు బిల్లింగ్ అడ్డంకులను పరిష్కరించండి.",
			cannotFinalizeTitle: "బిల్లును ఇంకా ఖరారు చేయలేరు",
			initOpeningBalancesLink: "ప్రారంభ నిల్వలను ప్రారంభించండి",
			openDailyDeliveriesLink: "రోజువారీ డెలివరీలను తెరవండి",
			missingDatesSample: "తప్పిపోయిన తేదీల నమూనా:",
			billingNoticesTitle: "బిల్లింగ్ గమనికలు",
			includePreCutoverStrong: "ప్రారంభ నిల్వ కట్‌ఓవర్ తేదీకి ముందున్న డెలివరీలను చేర్చండి",
			includePreCutoverHelp: "ఆ పాత డెలివరీలు ఇప్పటికే కస్టమర్ ప్రారంభ నిల్వలో చేర్చబడి ఉంటే దీన్ని ఎంపిక చేయవద్దు.",
			includePreCutoverItemsAmount: " ({{count}} అంశం(లు) మొత్తం {{amount}})",
			preCutoverDatesPrefix: "కట్‌ఓవర్ పూర్వ తేదీలు: {{dates}}",
			confirmPreCutoverLabel: "ఈ కట్‌ఓవర్ పూర్వ డెలివరీలు ప్రారంభ నిల్వలో చేర్చబడలేదని నేను నిర్ధారిస్తున్నాను.",
			preCutoverReasonLabel: "కట్‌ఓవర్ పూర్వ డెలివరీలను చేర్చడానికి ఆడిట్ కారణం *",
			preCutoverReasonPlaceholder: "ఉదా., ప్రారంభ నిల్వలో అక్టోబర్ 1–2 డెలివరీలు మినహాయించబడ్డాయి",
			table: {
				itemRateGroup: "అంశం / ధర గ్రూప్",
				visits: "సందర్శనలు",
				totalQty: "మొత్తం పరిమాణం",
				rate: "ధర",
				amount: "మొత్తం",
				empty: "ఈ కాలంలో పూర్తయిన అన్‌లాక్ డెలివరీలు లేవు."
			},
			additionalChargeLabel: "అదనపు చార్జీ (₹ ఐచ్ఛికం)",
			additionalChargePlaceholder: "ఉదా., కంటైనర్ డిపాజిట్ లేదా డెలివరీ చార్జీ",
			discountLabel: "బిల్లు డిస్కౌంట్ (₹ ఐచ్ఛికం)",
			discountPlaceholder: "ఉదా., నాణ్యత క్రెడిట్ లేదా రౌండింగ్ డిస్కౌంట్",
			billNotesLabel: "బిల్లు గమనికలు (ఐచ్ఛికం)",
			billNotesPlaceholder: "ఈ బిల్లుపై ముద్రించబడే ఐచ్ఛిక గమనిక",
			totals: {
				deliveriesSubtotal: "డెలివరీల ఉప-మొత్తం ({{count}} అంశాలు)",
				additionalCharge: "అదనపు చార్జీ",
				discount: "డిస్కౌంట్",
				currentBillTotal: "ప్రస్తుత బిల్లు మొత్తం",
				previousUnpaidDues: "గత బకాయిల స్నాప్‌షాట్",
				advanceAutoApplied: "అందుబాటులో ఉన్న అడ్వాన్స్ ఆటో-వర్తింపు",
				projectedNetPayable: "అంచనా ప్రస్తుత బిల్లు నికర చెల్లింపు"
			},
			posting: "బిల్లు పోస్ట్ అవుతోంది...",
			postSupplemental: "అదనపు బిల్లు పోస్ట్ చేయండి",
			postRegular: "ఖరారు చేసి బిల్లు పోస్ట్ చేయండి"
		},
		fulfilment: {
			summaryTitle: "పంపిణీ సారాంశం",
			homeDelivery: "హోమ్ డెలివరీ",
			storePickup: "స్టోర్ పికప్",
			homeDeliverySubtotal: "హోమ్ డెలివరీ ఉప-మొత్తం",
			storePickupSubtotal: "స్టోర్ పికప్ ఉప-మొత్తం",
			combinedSubtotal: "సంయుక్త ఉప-మొత్తం",
			pickupItemsSub: "{{count}} పికప్ అంశం(లు)",
			mixedLabel: "మిశ్రమం: హోమ్ డెలివరీ & స్టోర్ పికప్",
			includesExtra: "అదనంగా {{qty}} కలిపి",
			modeCol: "విధానం",
			openDailyPickupsLink: "రోజువారీ పికప్‌లను తెరవండి"
		}
	},
	shared: {
		pdfModal: {
			downloadPdf: "PDF డౌన్‌లోడ్ చేయండి",
			printA4: "A4 ప్రింట్ చేయండి",
			closeAria: "PDF ప్రివ్యూ మూసివేయండి",
			mobileHintTap: "మొబైల్ బ్రౌజర్‌లలో",
			mobileHintToSave: "తెరవడానికి లేదా సేవ్ చేయడానికి పైన ఉన్న",
			mobileHintCleanly: "పై నొక్కండి.",
			invoice: {
				defaultTitle: "నెలవారీ బిల్లు",
				title: "{{label}} · A4 PDF",
				ariaLabel: "నెలవారీ బిల్లు PDF ప్రివ్యూ",
				loadingText: "A4 నెలవారీ బిల్లు PDF రూపొందుతోంది...",
				errorTitle: "బిల్లు PDF లోడ్ చేయడం సాధ్యం కాలేదు",
				fallbackError: "నెలవారీ బిల్లు PDF లోడ్ చేయడం సాధ్యం కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి."
			},
			receipt: {
				refundFallback: "రీఫండ్ రసీదు",
				paymentFallback: "చెల్లింపు రసీదు",
				title: "{{label}} · A4 PDF",
				refundAriaLabel: "రీఫండ్ రసీదు PDF ప్రివ్యూ",
				paymentAriaLabel: "చెల్లింపు రసీదు PDF ప్రివ్యూ",
				refundLoadingText: "A4 రీఫండ్ రసీదు PDF రూపొందుతోంది...",
				paymentLoadingText: "A4 చెల్లింపు రసీదు PDF రూపొందుతోంది...",
				refundErrorTitle: "రీఫండ్ రసీదు PDF లోడ్ చేయడం సాధ్యం కాలేదు",
				paymentErrorTitle: "చెల్లింపు రసీదు PDF లోడ్ చేయడం సాధ్యం కాలేదు",
				refundFallbackError: "రీఫండ్ రసీదు PDF లోడ్ చేయడం సాధ్యం కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.",
				paymentFallbackError: "చెల్లింపు రసీదు PDF లోడ్ చేయడం సాధ్యం కాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి."
			}
		},
		whatsappModal: {
			titleFallback: "WhatsApp ద్వారా షేర్ చేయండి",
			subtitle: "WhatsApp తెరవడానికి ముందు సందేశాన్ని ప్రివ్యూ చేయండి",
			closeAria: "WhatsApp షేర్ విండోను మూసివేయండి",
			loading: "ఖచ్చితమైన నిల్వలు మరియు సందేశ ప్రివ్యూ సిద్ధమవుతోంది",
			loadErrorTitle: "WhatsApp షేర్ సిద్ధం చేయడం సాధ్యం కాలేదు",
			loadErrorFallback: "దయచేసి మళ్ళీ ప్రయత్నించండి.",
			noPhoneSaved: "ఫోన్ నంబర్ సేవ్ కాలేదు",
			sourceWhatsapp: "WhatsApp #",
			sourceMobile: "మొబైల్ #",
			phoneMeta: "wa.me/{{number}} ({{source}})",
			invalidPhone: "చెల్లని లేదా లేని ఫోన్ నంబర్",
			phoneErrorDefault: "WhatsApp షేరింగ్ కోసం కస్టమర్ ఫోన్ నంబర్ చెల్లదు.",
			phoneUpdateHint: "ముందుగా కస్టమర్ ప్రొఫైల్‌లో మొబైల్/WhatsApp నంబర్‌ను అప్‌డేట్ చేయండి.",
			cards: {
				originalBillAmount: "అసలు బిల్లు మొత్తం",
				remainingOnBill: "బిల్లుపై మిగిలిన మొత్తం",
				paymentReceived: "అందిన చెల్లింపు",
				refundAmount: "రీఫండ్ మొత్తం",
				periodOpening: "కాలం ప్రారంభ నిల్వ",
				periodClosing: "కాలం ముగింపు నిల్వ",
				currentCustomerBalance: "ప్రస్తుత కస్టమర్ నిల్వ",
				availableAdvance: "అందుబాటులో ఉన్న అడ్వాన్స్"
			},
			messagePreviewLabel: "సందేశ ప్రివ్యూ (WhatsApp తెరవడానికి ముందు సవరించవచ్చు)",
			resetMessage: "సందేశం రీసెట్ చేయండి",
			pdfGuidanceBase: "WhatsApp డీప్ లింక్‌లు ముందుగా నింపిన సందేశంతో తెరవబడతాయి, కానీ PDF ఫైళ్లను ఆటోమేటిక్‌గా జత చేయలేవు.",
			pdfGuidanceWebShare: "మద్దతు ఉన్న మొబైల్/డెస్క్‌టాప్ బ్రౌజర్‌లలో పరికరం ద్వారా PDF షేర్ చేయండి ఉపయోగించండి లేదా PDF డౌన్‌లోడ్ చేసి WhatsApp లో మాన్యువల్‌గా జత చేయండి.",
			pdfGuidanceManual: "ముందుగా PDF డౌన్‌లోడ్ చేసి WhatsApp చాట్ లోపల మాన్యువల్‌గా జత చేయండి.",
			downloadingPdf: "PDF డౌన్‌లోడ్ అవుతోంది...",
			downloadPdf: "PDF డౌన్‌లోడ్ చేయండి",
			preparingPdf: "PDF సిద్ధమవుతోంది...",
			sharePdfViaDevice: "పరికరం ద్వారా PDF షేర్ చేయండి",
			copied: "కాపీ అయింది",
			copyMessage: "సందేశాన్ని కాపీ చేయండి",
			openWhatsApp: "WhatsApp తెరవండి",
			notices: {
				clipboardUnavailable: "ఈ బ్రౌజర్‌లో క్లిప్‌బోర్డ్ అందుబాటులో లేదు. సందేశాన్ని మాన్యువల్‌గా ఎంచుకుని కాపీ చేయండి.",
				copyFailed: "ఆటోమేటిక్ కాపీ సాధ్యం కాలేదు. సందేశాన్ని మాన్యువల్‌గా ఎంచుకుని కాపీ చేయండి.",
				downloadedManualAttach: "{{filename}} డౌన్‌లోడ్ అయింది. ఇప్పుడు మీరు దీన్ని WhatsApp లోపల మాన్యువల్‌గా జత చేయవచ్చు.",
				pdfDownloadError: "PDF పత్రాన్ని డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు.",
				directShareUnsupported: "మీ బ్రౌజర్ డైరెక్ట్ PDF ఫైల్ షేరింగ్‌కు మద్దతు ఇవ్వదు. క్రింద PDF డౌన్‌లోడ్ చేసి WhatsApp లో మాన్యువల్‌గా జత చేయండి.",
				directShareUnavailable: "ఈ పరికరం/బ్రౌజర్‌లో డైరెక్ట్ PDF షేరింగ్ అందుబాటులో లేదు. దయచేసి PDF డౌన్‌లోడ్ చేసి WhatsApp లో మాన్యువల్‌గా జత చేయండి."
			}
		}
	},
	payments: {
		paymentStatus: {
			POSTED: "పోస్ట్ చేయబడింది",
			REVERSED: "తిప్పబడింది"
		},
		targetTypes: {
			INVOICE: "ఇన్‌వాయిస్ (బిల్లు)",
			OPENING_BALANCE: "ప్రారంభ బ్యాలెన్స్"
		},
		eligibility: {
			selectCustomer: "ఖాతా వివరాలు లోడ్ చేయడానికి మరియు చెల్లింపు నమోదు చేయడానికి కస్టమర్‌ను ఎంచుకోండి.",
			accountLoadError: "కస్టమర్ ఖాతా సారాంశాన్ని లోడ్ చేయడం సాధ్యం కాలేదు. చెల్లింపు నమోదు చేసే ముందు మళ్ళీ ప్రయత్నించండి.",
			accountLoading: "కస్టమర్ ఆర్థిక ఖాతా సారాంశం లోడ్ అవుతోంది...",
			openingBalancePending: "ఈ కస్టమర్ కోసం ప్రారంభ బ్యాలెన్స్ ప్రారంభించడం పెండింగ్‌లో ఉంది. చెల్లింపులు నమోదు చేసే ముందు ప్రారంభ బ్యాలెన్స్‌లను దిగుమతి చేయండి.",
			inactiveWithDues: "నిష్క్రియ కస్టమర్‌కు బాకీ ఉంది — ఓపెన్ బ్యాలెన్స్ తీర్చడానికి చెల్లింపు అనుమతించబడుతుంది.",
			inactiveNoDues: "నిష్క్రియ కస్టమర్‌కు ప్రస్తుతం ఎటువంటి ఓపెన్ బాకీలు లేవు.",
			advanceOnly: "చెల్లించని బిల్లులు లేదా ఓపెన్ బాకీలు లేవు. నమోదు చేసిన ఏ చెల్లింపు అయినా కేటాయించని అడ్వాన్స్ క్రెడిట్‌గా నిల్వ చేయబడుతుంది."
		},
		selector: {
			selectedCustomerFallback: "ఎంచుకున్న కస్టమర్",
			customerLabel: "కస్టమర్ *",
			clearInvoiceLock: "కస్టమర్‌ను మార్చడానికి బిల్లు ఎంపికను క్లియర్ చేయండి",
			tiedToInvoice: "బిల్లుకు లింక్ చేయబడింది",
			changeCustomer: "కస్టమర్‌ను మార్చండి",
			keepSelected: "ఎంచుకున్నది ఉంచండి",
			switchCustomer: "మార్చండి",
			searchPlaceholder: "పేరు, కోడ్, మొబైల్, ప్రాంతం లేదా చిరునామా శోధించండి...",
			searchAria: "చెల్లింపు కోసం కస్టమర్లను శోధించండి",
			clearSearchAria: "కస్టమర్ శోధనను క్లియర్ చేయండి",
			loading: "కస్టమర్లు లోడ్ అవుతున్నారు...",
			loadError: "కస్టమర్లను లోడ్ చేయడం సాధ్యం కాలేదు.",
			noMatches: "“{{query}}” కోసం సరిపోలే కస్టమర్లు కనుగొనబడలేదు.",
			clearSearch: "శోధనను క్లియర్ చేయండి",
			noCustomersYet: "ఈ దుకాణంలో ఇంకా కస్టమర్లు లేరు. చెల్లింపులు నమోదు చేసే ముందు కస్టమర్‌ను జోడించండి.",
			listboxAria: "అర్హత గల కస్టమర్లు",
			openingPending: "ప్రారంభ బ్యాలెన్స్ ప్రారంభించడం పెండింగ్‌లో ఉంది",
			pagination: "పేజీ {{page}} / {{totalPages}} ({{count}} కస్టమర్లు)",
			prev: "మునుపటి",
			next: "తరువాతి"
		},
		formModal: {
			title: "కస్టమర్ చెల్లింపును నమోదు చేయండి",
			titleWithCustomer: "కస్టమర్ చెల్లింపును నమోదు చేయండి — {{name}}",
			subtitle: "ఓపెన్ బాకీలకు మించి మిగిలిన ఏ మొత్తం అయినా సురక్షితంగా కేటాయించని అడ్వాన్స్ క్రెడిట్‌గా ఉంటుంది.",
			validation: {
				selectCustomer: "దయచేసి కస్టమర్‌ను ఎంచుకోండి.",
				accountNotReady: "కస్టమర్ ఆర్థిక ఖాతా చెల్లింపు నమోదుకు సిద్ధంగా లేదు.",
				manualExceedsAmount: "మొత్తం మాన్యువల్ కేటాయింపులు చెల్లింపు మొత్తాన్ని మించకూడదు.",
				chequeRefRequired: "చెక్కు చెల్లింపులకు చెక్కు నంబర్ / బ్యాంక్ రిఫరెన్స్ అవసరం.",
				submitError: "చెల్లింపును నమోదు చేయడం సాధ్యం కాలేదు."
			},
			loadingSummary: "కస్టమర్ ఆర్థిక ఖాతా సారాంశం లోడ్ అవుతోంది...",
			summaryLoadError: "కస్టమర్ ఆర్థిక సారాంశాన్ని లోడ్ చేయడం సాధ్యం కాలేదు.",
			netLabel: "నికర: {{balance}}",
			outstandingDues: "బాకీ ఉన్న మొత్తం",
			unpaidInvoices: "చెల్లించని బిల్లులు",
			availableAdvance: "అందుబాటులో ఉన్న అడ్వాన్స్",
			openingBalanceWarning: "ప్రారంభ బ్యాలెన్స్ ({{amount}} {{type}}) ఇంకా లెడ్జర్‌లో ప్రారంభించబడలేదు. చెల్లింపు పోస్ట్ చేసే ముందు ప్రారంభ బ్యాలెన్స్‌లను దిగుమతి చేయండి.",
			reviewAndImport: "సమీక్షించి దిగుమతి చేయండి",
			fields: {
				amountReceived: "స్వీకరించిన మొత్తం (₹) *",
				amountPlaceholder: "ఉదా., 1500",
				paymentDate: "చెల్లింపు తేదీ *",
				paymentMethod: "చెల్లింపు విధానం *",
				chequeClearedOption: "చెక్కు (క్లియర్ అయింది)",
				chequeReferenceLabel: "క్లియర్ అయిన చెక్కు నంబర్ / బ్యాంక్ రిఫరెన్స్ *",
				referenceLabel: "రిఫరెన్స్ / UTR / చెక్కు # (ఐచ్ఛికం)",
				chequeReferencePlaceholder: "క్లియర్ అయిన చెక్కు నంబర్ & బ్యాంక్ నమోదు చేయండి...",
				referencePlaceholder: "ఉదా., UPI రిఫరెన్స్ 4129...",
				chequeHint: "క్లియర్ అయిన చెక్కు మాత్రమే: బ్యాంక్ క్లియరెన్స్ తర్వాత మాత్రమే చెక్కు చెల్లింపులను నమోదు చేయండి.",
				allocationStrategy: "కేటాయింపు వ్యూహం",
				strategyFifo: "పాత బాకీ ముందుగా (FIFO)",
				strategyManual: "బిల్లు వారీగా మాన్యువల్ కేటాయింపు",
				notesLabel: "గమనికలు (ఐచ్ఛికం)",
				notesPlaceholder: "ఐచ్ఛిక రసీదు గమనికలు"
			},
			previewWarning: "ప్రివ్యూ హెచ్చరిక.",
			preview: {
				title: "లైవ్ కేటాయింపు ప్రివ్యూ",
				current: "ప్రస్తుతం: {{balance}}",
				projected: "అంచనా: {{balance}}",
				manualPrompt: "నిర్దిష్ట చెల్లించని బిల్లులు / బాకీలకు వర్తింపజేయడానికి ₹ నమోదు చేయండి:",
				unpaidItem: "చెల్లించనిది: {{amount}}",
				dueDate: "గడువు {{date}}",
				unappliedRetained: "మిగిలిన కేటాయించని అడ్వాన్స్"
			},
			saving: "చెల్లింపు సేవ్ అవుతోంది...",
			save: "చెల్లింపు సేవ్ చేయండి",
			fillFullDue: "పూర్తి బకాయి నింపండి ({{amount}})",
			otherMethodAria: "ఇతర చెల్లింపు విధానం",
			otherMethodOption: "ఇతరం (బ్యాంక్ / చెక్కు)...",
			advancedOptionsToggle: "తేదీ, రిఫరెన్స్, మాన్యువల్ కేటాయింపు & గమనికలు",
			receiptStep: {
				title: "చెల్లింపు నమోదైంది — రసీదు సిద్ధంగా ఉంది",
				subtitle: "రసీదు {{number}}",
				customer: "కస్టమర్",
				method: "చెల్లింపు విధానం",
				openFullReceipt: "రసీదు తెరవండి",
				recordAnother: "మరొకటి నమోదు చేయండి"
			}
		},
		page: {
			pageTitle: "కస్టమర్ చెల్లింపులు",
			heading: "చెల్లింపు రసీదులు & వసూళ్లు",
			subtitle: "నగదు, UPI, బ్యాంక్ బదిలీ & చెక్కు చెల్లింపులు, కేటాయింపులు మరియు అడ్వాన్స్ క్రెడిట్‌లను ట్రాక్ చేయండి.",
			exportCsv: "CSV ఎగుమతి చేయండి",
			recordPayment: "చెల్లింపు నమోదు చేయండి",
			simplified: {
				filtersAndExport: "ఫిల్టర్లు & CSV ఎగుమతి",
				openReceipt: "రసీదు తెరవండి"
			},
			pdfError: "చెల్లింపు రసీదు PDF డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు.",
			loadError: "చెల్లింపులను లోడ్ చేయడం సాధ్యం కాలేదు.",
			loading: "చెల్లింపులు లోడ్ అవుతున్నాయి",
			filters: {
				searchPlaceholder: "రసీదు #, రిఫరెన్స్ #, కస్టమర్ శోధించండి...",
				fromDateAria: "ప్రారంభ తేదీ",
				toDateAria: "ముగింపు తేదీ",
				allModes: "అన్ని విధానాలు",
				bankShort: "బ్యాంక్",
				allStatus: "అన్ని స్థితులు"
			},
			empty: {
				title: "కస్టమర్ చెల్లింపులు ఏవీ నమోదు కాలేదు",
				description: "నెలవారీ బిల్లులను క్లియర్ చేయడానికి లేదా అడ్వాన్స్ క్రెడిట్‌లను జోడించడానికి కస్టమర్ల నుండి నగదు, UPI లేదా బ్యాంక్ చెల్లింపులను నమోదు చేయండి."
			},
			table: {
				receiptNumber: "రసీదు #",
				date: "తేదీ",
				customer: "కస్టమర్",
				modeRef: "విధానం / రిఫరెన్స్",
				amount: "మొత్తం",
				allocated: "కేటాయించినది",
				unapplied: "కేటాయించనిది",
				status: "స్థితి",
				receiptPdf: "రసీదు PDF",
				customerFallback: "కస్టమర్"
			},
			actions: {
				preview: "ప్రివ్యూ",
				saving: "సేవ్ అవుతోంది...",
				pdf: "PDF",
				print: "ప్రింట్",
				whatsapp: "WhatsApp",
				downloadAria: "{{number}} కోసం రసీదు PDF డౌన్‌లోడ్ చేయండి",
				printAria: "{{number}} కోసం A4 రసీదు ప్రింట్ చేయండి",
				whatsappAria: "{{number}} ని WhatsApp లో భాగస్వామ్యం చేయండి",
				shareHint: "{{number}} భాగస్వామ్యం చేయండి"
			},
			pagination: {
				summary: "పేజీ {{page}} / {{totalPages}} ({{count}} రసీదులు)",
				previous: "మునుపటి",
				next: "తరువాతి"
			}
		},
		detail: {
			pageTitleFallback: "చెల్లింపు రసీదు",
			backLink: "కస్టమర్ చెల్లింపులకు తిరిగి వెళ్ళండి",
			loading: "చెల్లింపు రసీదు లోడ్ అవుతోంది",
			loadError: "చెల్లింపు రసీదును లోడ్ చేయడం సాధ్యం కాలేదు.",
			advancedControlsToggle: "అధునాతన అకౌంటింగ్ నియంత్రణలు (తొలగింపు / రివర్స్)",
			feedback: {
				allocated: "{{allocated}} కేటాయించబడింది ({{remaining}} కేటాయించనిది మిగిలి ఉంది).",
				allocateError: "కేటాయించని చెల్లింపు క్రెడిట్‌ను కేటాయించడం సాధ్యం కాలేదు.",
				reversed: "చెల్లింపు తిప్పబడింది మరియు సంబంధిత కేటాయింపులు మళ్ళీ తెరవబడ్డాయి.",
				reverseError: "చెల్లింపును తిప్పడం సాధ్యం కాలేదు.",
				unallocated: "{{count}} కేటాయింపు(లు) తొలగించబడ్డాయి ({{amount}} కేటాయించని క్రెడిట్‌కు తిరిగి వచ్చింది).",
				unallocateError: "చెల్లింపు కేటాయింపును తొలగించడం సాధ్యం కాలేదు.",
				pdfError: "రసీదు PDF డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు."
			},
			actions: {
				previewReceipt: "రసీదు ప్రివ్యూ",
				downloading: "డౌన్‌లోడ్ అవుతోంది...",
				downloadPdf: "PDF డౌన్‌లోడ్ చేయండి",
				shareWhatsapp: "WhatsApp ద్వారా భాగస్వామ్యం చేయండి",
				printA4: "A4 ప్రింట్ చేయండి",
				allocateCredit: "కేటాయించని క్రెడిట్ కేటాయించండి",
				unallocate: "కేటాయింపులను తొలగించండి",
				reversePayment: "చెల్లింపును తిప్పండి",
				shareHint: "{{number}} భాగస్వామ్యం చేయండి"
			},
			linkedRefundNote: "గమనిక: ఈ చెల్లింపులో {{amount}} లింక్ చేయబడిన రీఫండ్‌లు ఉన్నాయి మరియు దీనిని తిప్పడం సాధ్యం కాదు.",
			customerPrefix: "కస్టమర్:",
			customerFallback: "కస్టమర్",
			datePrefix: "తేదీ: {{date}}",
			kpi: {
				receiptAmount: "రసీదు మొత్తం",
				allocated: "కేటాయించినది",
				refunded: "రీఫండ్ చేయబడినది",
				unappliedAdvance: "కేటాయించని అడ్వాన్స్"
			},
			meta: {
				paymentMethod: "చెల్లింపు విధానం",
				referenceNumber: "రిఫరెన్స్ నంబర్",
				notes: "గమనికలు"
			},
			reversedBanner: "తిప్పబడింది: {{reason}} ({{date}})",
			reversedFallback: "తిప్పబడింది",
			allocations: {
				heading: "కేటాయింపులు ({{count}})",
				empty: "ఈ చెల్లింపు నుండి ఇంకా ఎటువంటి కేటాయింపులు వర్తింపజేయబడలేదు.",
				date: "తేదీ",
				appliedTo: "వర్తింపజేసినది",
				amount: "మొత్తం",
				status: "స్థితి"
			},
			refunds: {
				heading: "లింక్ చేసిన రీఫండ్‌లు ({{count}})",
				viewReceipt: "రీఫండ్ రసీదు చూడండి",
				saving: "సేవ్ అవుతోంది...",
				pdf: "PDF",
				whatsapp: "WhatsApp",
				whatsappAria: "{{number}} ని WhatsApp లో భాగస్వామ్యం చేయండి"
			},
			auditTrail: "ఆడిట్ ట్రయల్",
			allocateModal: {
				title: "కేటాయించని క్రెడిట్‌ను కేటాయించండి ({{amount}})",
				strategyLabel: "కేటాయింపు వ్యూహం",
				strategyAuto: "పాత బాకీ ముందుగా (ఆటో)",
				strategyManual: "బిల్లు వారీగా మాన్యువల్ కేటాయింపు",
				openAmount: "ఓపెన్ బాకీ: {{amount}}",
				submitting: "కేటాయించబడుతోంది...",
				submit: "కేటాయింపు వర్తింపజేయండి"
			},
			reverseModal: {
				title: "చెల్లింపును తిప్పండి ({{number}})",
				description: "తిప్పడం వలన ఈ రసీదు నుండి అన్ని సక్రియ కేటాయింపులు రద్దు అవుతాయి మరియు రివర్సింగ్ లెడ్జర్ డెబిట్ పోస్ట్ అవుతుంది.",
				reasonLabel: "తిప్పడానికి కారణం *",
				reasonPlaceholder: "ఉదా., చెక్కు బౌన్స్ అయింది లేదా డూప్లికేట్ UPI ఎంట్రీ",
				confirmLabel: "ఈ చెల్లింపు రసీదును తిప్పడానికి నేను ధృవీకరిస్తున్నాను.",
				submitting: "తిప్పబడుతోంది...",
				submit: "తిప్పడాన్ని ధృవీకరించండి"
			},
			unallocateModal: {
				title: "చెల్లింపు కేటాయింపును తొలగించండి ({{number}})",
				description: "కేటాయింపును తొలగించడం వలన ఈ చెల్లింపు రసీదు పోస్ట్ చేయబడిన స్థితిలోనే ఉంటూ, ఎంచుకున్న బిల్లు లేదా ప్రారంభ బాకీ కేటాయింపులను తిరిగి కేటాయించని కస్టమర్ క్రెడిట్‌కు మారుస్తుంది (తద్వారా బిల్లులను రద్దు చేయవచ్చు లేదా మళ్ళీ కేటాయించవచ్చు).",
				selectPrompt: "కేటాయింపులను ఎంచుకోండి (అన్నింటినీ తొలగించడానికి అన్నీ అన్‌చెక్ చేసి ఉంచండి):",
				reasonLabel: "కేటాయింపు తొలగించడానికి కారణం *",
				reasonPlaceholder: "ఉదా., నెలవారీ బిల్లును రద్దు చేసి మళ్ళీ జారీ చేయాలి",
				confirmLabel: "ఈ చెల్లింపు నుండి {{scope}} కేటాయింపు(ల)ను తొలగించడానికి నేను ధృవీకరిస్తున్నాను.",
				scopeSelected: "{{count}} ఎంచుకున్నవి",
				scopeAll: "అన్ని సక్రియ",
				submitting: "తొలగించబడుతోంది...",
				submit: "తొలగింపును ధృవీకరించండి"
			}
		}
	},
	accounts: {
		adjustmentKind: {
			DISCOUNT: "తగ్గింపు / మాఫీ",
			ADDITIONAL_CHARGE: "అదనపు ఛార్జీ",
			BILLING_CORRECTION: "బిల్లింగ్ సవరణ",
			OUTSTANDING_CORRECTION: "బాకీ సవరణ",
			PROMOTIONAL_CREDIT: "ప్రమోషనల్ క్రెడిట్",
			OTHER: "ఇతర"
		},
		ledgerDirection: {
			CREDIT: "క్రెడిట్",
			DEBIT: "డెబిట్"
		},
		recordStatus: {
			POSTED: "పోస్ట్ చేయబడింది",
			REVERSED: "తిప్పబడింది"
		},
		refundModal: {
			title: "అడ్వాన్స్ రీఫండ్ జారీ చేయండి — {{name}}",
			refundableAdvance: "రీఫండ్ చేయదగిన కేటాయించని అడ్వాన్స్: {{amount}}",
			nonRefundableNote: "ప్రమోషనల్ / తగ్గింపు క్రెడిట్‌లు ({{amount}}) బిల్లుల సర్దుబాటుకు మాత్రమే ఉపయోగపడతాయి మరియు నగదుగా రీఫండ్ చేయబడవు.",
			validation: {
				exceedsRefundable: "రీఫండ్ మొత్తం రీఫండ్ చేయదగిన అడ్వాన్స్ ({{amount}}) కంటే ఎక్కువగా ఉండకూడదు.",
				chequeRefRequired: "చెక్కు రీఫండ్‌లకు చెక్కు నంబర్ / బ్యాంక్ రిఫరెన్స్ అవసరం.",
				reasonMinLength: "దయచేసి రీఫండ్ కారణం నమోదు చేయండి (కనీసం 3 అక్షరాలు).",
				submitError: "రీఫండ్ జారీ చేయడం సాధ్యం కాలేదు."
			},
			fields: {
				creditSource: "క్రెడిట్ మూలం (ఐచ్ఛికం)",
				autoSelectSource: "సరిపోయే కేటాయించని క్రెడిట్‌ను స్వయంచాలకంగా ఎంచుకోండి",
				sourceOption: "{{label}} ({{date}}) — అందుబాటులో {{amount}}",
				refundAmount: "రీఫండ్ మొత్తం (₹) *",
				amountPlaceholder: "ఉదా., 200",
				refundDate: "రీఫండ్ తేదీ",
				method: "విధానం",
				chequeReferenceLabel: "చెక్కు నంబర్ / బ్యాంక్ రిఫరెన్స్ *",
				referenceLabel: "రిఫరెన్స్ # (ఐచ్ఛికం)",
				chequeReferencePlaceholder: "చెక్కు నంబర్ & బ్యాంక్ నమోదు చేయండి...",
				referencePlaceholder: "UPI / చెక్కు / నగదు వోచర్ రిఫరెన్స్",
				reasonLabel: "కారణం *",
				reasonPlaceholder: "ఉదా., కస్టమర్ మరొక ఊరికి వెళ్లారు, మిగిలిన అడ్వాన్స్ తిరిగి ఇస్తున్నాము"
			},
			submitting: "రీఫండ్ జారీ అవుతోంది...",
			submit: "రీఫండ్ జారీ చేయండి"
		},
		adjustmentModal: {
			title: "లెడ్జర్ సర్దుబాటును పోస్ట్ చేయండి — {{name}}",
			subtitle: "సర్దుబాట్లు నేరుగా మార్పులేని కస్టమర్ లెడ్జర్‌కు పోస్ట్ అవుతాయి.",
			validation: {
				reasonMinLength: "దయచేసి స్పష్టమైన కారణాన్ని అందించండి (కనీసం 3 అక్షరాలు).",
				submitError: "సర్దుబాటును సేవ్ చేయడం సాధ్యం కాలేదు."
			},
			fields: {
				adjustmentKind: "సర్దుబాటు రకం",
				ledgerDirection: "లెడ్జర్ దిశ",
				creditOption: "క్రెడిట్ (కస్టమర్ బాకీని తగ్గిస్తుంది)",
				debitOption: "డెబిట్ (కస్టమర్ బాకీని పెంచుతుంది)",
				amount: "మొత్తం (₹) *",
				amountPlaceholder: "ఉదా., 100",
				effectiveDate: "అమలు తేదీ",
				autoAllocate: "పాత ఓపెన్ బాకీలకు క్రెడిట్‌ను స్వయంచాలకంగా వర్తింపజేయండి",
				isRefundableCredit: "నగదు రీఫండ్‌కు అర్హమైనది (అన్‌చెక్ చేస్తే ప్రమోషనల్/తగ్గింపు క్రెడిట్‌లు నాన్-రీఫండబుల్‌గా ఉంటాయి)",
				reasonLabel: "కారణం *",
				reasonPlaceholder: "ఈ సర్దుబాటు ఎందుకు పోస్ట్ చేయబడుతుందో వివరించండి"
			},
			submitting: "పోస్ట్ అవుతోంది...",
			submit: "సర్దుబాటు పోస్ట్ చేయండి"
		},
		statementModal: {
			ariaLabel: "{{name}} కోసం ఖాతా స్టేట్‌మెంట్",
			title: "కస్టమర్ ఖాతా స్టేట్‌మెంట్",
			istPeriod: "IST కాలపరిమితి:",
			closeAria: "ఖాతా స్టేట్‌మెంట్ మోడల్ మూసివేయండి",
			pdfError: "ఖాతా స్టేట్‌మెంట్ PDF డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు.",
			validation: {
				datesRequired: "దయచేసి ప్రారంభ తేదీ మరియు ముగింపు తేదీ రెండింటినీ ఎంచుకోండి.",
				invalidFormat: "దయచేసి YYYY-MM-DD ఆకృతిలో చెల్లుబాటు అయ్యే క్యాలెండర్ తేదీలను నమోదు చేయండి.",
				startAfterEnd: "ప్రారంభ తేదీ ముగింపు తేదీ కంటే ముందుగా లేదా సమానంగా ఉండాలి.",
				maxRangeExceeded: "ఖాతా స్టేట్‌మెంట్‌లు ప్రతి అభ్యర్థనకు గరిష్టంగా 12 నెలలకు పరిమితం చేయబడ్డాయి (ఈ ప్రారంభ తేదీకి {{date}} వరకు)."
			},
			presets: {
				current_month: "ప్రస్తుత నెల",
				previous_month: "గత నెల",
				last_3_months: "గత 3 నెలలు",
				last_6_months: "గత 6 నెలలు",
				current_fy: "ప్రస్తుత ఆర్థిక సంవత్సరం (ఏప్రిల్–మార్చి)",
				custom: "కస్టమ్ పరిధి"
			},
			fromDateLabel: "ప్రారంభ తేదీ (IST)",
			toDateLabel: "ముగింపు తేదీ (IST)",
			maxRangeHint: "ఒక్కో స్టేట్‌మెంట్‌కు గరిష్టంగా 12 క్యాలెండర్ నెలలు.",
			loading: "కస్టమర్ ఖాతా స్టేట్‌మెంట్ సిద్ధమవుతోంది",
			loadErrorTitle: "ఖాతా స్టేట్‌మెంట్ రూపొందించడం సాధ్యం కాలేదు",
			loadErrorFallback: "కస్టమర్ లెడ్జర్‌ను ధృవీకరిస్తున్నప్పుడు ఊహించని లోపం జరిగింది.",
			unmigratedOpening: {
				title: "దిగుమతి కాని ప్రారంభ బ్యాలెన్స్ ఉంది",
				asOfSuffix: " ({{date}} నాటికి)",
				body: "{{amount}} ({{type}}{{asOf}}) ప్రారంభ బ్యాలెన్స్ ఇంకా లెడ్జర్‌లోకి దిగుమతి చేయబడలేదు మరియు స్టేట్‌మెంట్ మొత్తాల నుండి మినహాయించబడింది."
			},
			laterActivity: {
				title: "{{date}} తర్వాత ఖాతా కార్యకలాపాలు నమోదు చేయబడ్డాయి",
				bodyPrefix: "ముగింపు బ్యాలెన్స్",
				bodyWas: "నాటికి",
				bodyWhereas: ", కాగా ఈరోజు లైవ్ ఖాతా బ్యాలెన్స్"
			},
			summary: {
				openingBalance: "ప్రారంభ బ్యాలెన్స్",
				beforeDate: "{{date}} ముందు",
				billedNet: "బిల్ అయినది (నికర)",
				gross: "స్థూల: {{amount}}",
				paymentsNet: "చెల్లింపులు (నికర)",
				reversals: "తిప్పినవి: {{amount}}",
				adjustmentsNet: "సర్దుబాట్లు (నికర)",
				debitCreditHint: "+డెబిట్ / −క్రెడిట్",
				refundsIssued: "జారీ చేసిన రీఫండ్‌లు",
				periodTotal: "కాలపరిమితి మొత్తం",
				closingBalance: "ముగింపు బ్యాలెన్స్",
				asOfDate: "{{date}} నాటికి"
			},
			ledger: {
				heading: "కాలక్రమానుసార స్టేట్‌మెంట్ లెడ్జర్",
				transactionsCount: "{{count}} లావాదేవీ(లు)",
				columns: {
					date: "తేదీ",
					reference: "రిఫరెన్స్",
					description: "వివరణ",
					debit: "డెబిట్ (Dr)",
					credit: "క్రెడిట్ (Cr)",
					runningBalance: "నడుస్తున్న బ్యాలెన్స్"
				},
				openingTag: "ప్రారంభం",
				openingDescription: "ముందుకు తెచ్చిన ప్రారంభ బ్యాలెన్స్ ({{date}} ముందు)",
				emptyRange: "{{fromDate}} మరియు {{toDate}} మధ్య ఎటువంటి లావాదేవీలు పోస్ట్ కాలేదు.",
				emptyMobile: "ఈ కాలంలో ఎటువంటి లావాదేవీలు పోస్ట్ కాలేదు.",
				closingTag: "ముగింపు",
				closingDescription: "కాలపరిమితి మొత్తాలు & ముగింపు బ్యాలెన్స్ ({{date}} నాటికి)",
				mobileDebit: "+{{amount}} Dr",
				mobileCredit: "-{{amount}} Cr",
				mobileBalance: "బ్యాలెన్స్: {{balance}}",
				mobileTotals: "Dr {{debits}} · Cr {{credits}}"
			},
			footer: {
				readOnlyNote: "చదవడానికి మాత్రమే ధృవీకరించబడిన లెడ్జర్ స్టేట్‌మెంట్ · ఖాతా బ్యాలెన్స్‌లు మార్చబడవు.",
				previewPdf: "A4 PDF ప్రివ్యూ",
				printA4: "A4 ప్రింట్ చేయండి",
				downloading: "డౌన్‌లోడ్ అవుతోంది...",
				downloadPdf: "PDF డౌన్‌లోడ్ చేయండి",
				shareWhatsapp: "WhatsApp ద్వారా భాగస్వామ్యం చేయండి",
				shareHint: "ఖాతా స్టేట్‌మెంట్ · {{name}}"
			},
			pdfPreview: {
				title: "ఖాతా స్టేట్‌మెంట్ · {{name}}",
				subtitle: "{{code}} · {{fromDate}} నుండి {{toDate}} వరకు",
				ariaLabel: "{{name}} కోసం ఖాతా స్టేట్‌మెంట్ PDF ప్రివ్యూ",
				loadingText: "A4 ఖాతా స్టేట్‌మెంట్ PDF రూపొందించబడుతోంది...",
				errorTitle: "ఖాతా స్టేట్‌మెంట్ PDF లోడ్ చేయడం సాధ్యం కాలేదు",
				fallbackError: "ఖాతా స్టేట్‌మెంట్ PDF లోడ్ చేయడం సాధ్యం కాలేదు."
			}
		},
		tab: {
			loading: "కస్టమర్ ఖాతా లోడ్ అవుతోంది",
			loadError: "కస్టమర్ ఖాతా సారాంశాన్ని లోడ్ చేయడం సాధ్యం కాలేదు.",
			receiptPdfError: "రసీదు PDF డౌన్‌లోడ్ చేయడం సాధ్యం కాలేదు.",
			reverseAdjustmentError: "ఆర్థిక సర్దుబాటును తిప్పడం సాధ్యం కాలేదు.",
			unmigratedWarning: "ప్రారంభ బ్యాలెన్స్ ({{amount}} {{type}}) ఇంకా ఆర్థిక లెడ్జర్‌లోకి దిగుమతి చేయబడలేదు.",
			reviewAndImport: "సమీక్షించి దిగుమతి చేయండి",
			kpi: {
				netBalance: "నికర ఖాతా బ్యాలెన్స్",
				openDues: "ఓపెన్ చెల్లించని బాకీలు",
				openItemsCount: "{{count}} ఓపెన్ అంశాలు",
				unappliedAdvance: "కేటాయించని అడ్వాన్స్",
				advanceBreakdown: "{{refundable}} రీఫండ్ చేయదగినది · {{nonRefundable}} ప్రమోషనల్/నాన్-రీఫండబుల్",
				currentMonthUnbilled: "ప్రస్తుత నెల బిల్ కానివి",
				deliveredItemsCount: "{{count}} డెలివరీ చేసిన అంశాలు"
			},
			actions: {
				billingMonthAria: "బిల్లింగ్ నెల",
				previewBillMonth: "ప్రివ్యూ / నెల బిల్లు",
				recordPayment: "చెల్లింపు నమోదు చేయండి",
				addAdjustment: "సర్దుబాటు జోడించండి",
				issueRefund: "రీఫండ్ జారీ చేయండి",
				accountStatement: "ఖాతా స్టేట్‌మెంట్",
				sendReminderWhatsapp: "చెల్లింపు రిమైండర్ పంపండి (WhatsApp)",
				reminderHint: "చెల్లింపు రిమైండర్ · {{name}}",
				shareAdvanceWhatsapp: "అడ్వాన్స్ బ్యాలెన్స్ భాగస్వామ్యం చేయండి (WhatsApp)",
				advanceHint: "అడ్వాన్స్ అప్‌డేట్ · {{name}}"
			},
			subViews: {
				ledger: "ఖాతా లెడ్జర్",
				invoices: "బిల్లులు",
				payments: "చెల్లింపులు",
				adjustments: "సర్దుబాట్లు & రీఫండ్‌లు"
			},
			ledger: {
				heading: "కాలక్రమానుసార కస్టమర్ లెడ్జర్",
				fromDateAria: "లెడ్జర్ ప్రారంభ తేదీ",
				toDateAria: "లెడ్జర్ ముగింపు తేదీ",
				statementPdfShare: "స్టేట్‌మెంట్ PDF / షేర్",
				exportCsv: "CSV ఎగుమతి చేయండి",
				loading: "లెడ్జర్ ఎంట్రీలు లోడ్ అవుతున్నాయి",
				columns: {
					date: "తేదీ",
					entryNumber: "ఎంట్రీ #",
					description: "వివరణ",
					debit: "డెబిట్ (ఛార్జీ)",
					credit: "క్రెడిట్ (చెల్లింపు)",
					runningBalance: "నడుస్తున్న బ్యాలెన్స్",
					receipt: "రసీదు"
				},
				carryForwardTag: "ముందుకు తెచ్చినది",
				openingBeforeRange: "పరిధి ముందు ప్రారంభ బ్యాలెన్స్",
				empty: "ఈ తేదీ పరిధిలో లెడ్జర్ ఎంట్రీలు లేవు.",
				pdfButton: "PDF",
				periodTotals: "కాలపరిమితి మొత్తాలు & ముగింపు బ్యాలెన్స్",
				pagination: "పేజీ {{page}} / {{totalPages}}",
				previous: "మునుపటి",
				next: "తరువాతి"
			},
			invoices: {
				heading: "కస్టమర్ బిల్లులు",
				loading: "కస్టమర్ బిల్లులు లోడ్ అవుతున్నాయి",
				empty: "ఈ కస్టమర్ కోసం ఇంకా నెలవారీ బిల్లులు రూపొందించబడలేదు.",
				columns: {
					billNumber: "బిల్లు #",
					month: "నెల",
					dueDate: "గడువు తేదీ",
					total: "మొత్తం",
					remaining: "మిగిలినది",
					status: "స్థితి",
					action: "చర్య"
				},
				monthlyBillFallback: "నెలవారీ బిల్లు",
				shareHint: "{{label}} భాగస్వామ్యం చేయండి",
				whatsapp: "WhatsApp",
				payBill: "బిల్లు చెల్లించండి"
			},
			payments: {
				heading: "కస్టమర్ చెల్లింపులు",
				loading: "కస్టమర్ చెల్లింపులు లోడ్ అవుతున్నాయి",
				empty: "ఈ కస్టమర్ కోసం ఇంకా ఎటువంటి చెల్లింపులు నమోదు కాలేదు.",
				columns: {
					receiptNumber: "రసీదు #",
					date: "తేదీ",
					mode: "విధానం",
					amount: "మొత్తం",
					unapplied: "కేటాయించనిది",
					status: "స్థితి",
					receiptPdf: "రసీదు PDF"
				},
				preview: "ప్రివ్యూ",
				saving: "సేవ్ అవుతోంది...",
				pdf: "PDF",
				print: "ప్రింట్",
				whatsapp: "WhatsApp",
				shareHint: "{{number}} భాగస్వామ్యం చేయండి"
			},
			adjustmentsSection: {
				heading: "ఆర్థిక సర్దుబాట్లు",
				loading: "సర్దుబాట్లు లోడ్ అవుతున్నాయి",
				empty: "మాన్యువల్ క్రెడిట్‌లు లేదా డెబిట్ ఛార్జీలు ఏవీ నమోదు కాలేదు.",
				reverse: "తిప్పండి"
			},
			refundsSection: {
				heading: "కస్టమర్ రీఫండ్‌లు",
				loading: "రీఫండ్‌లు లోడ్ అవుతున్నాయి",
				empty: "ఈ కస్టమర్‌కు అడ్వాన్స్ రీఫండ్‌లు ఏవీ జారీ చేయబడలేదు.",
				viewReceipt: "రీఫండ్ రసీదు చూడండి",
				saving: "సేవ్ అవుతోంది...",
				downloadPdf: "PDF డౌన్‌లోడ్ చేయండి",
				printA4: "A4 ప్రింట్ చేయండి",
				whatsapp: "WhatsApp",
				shareHint: "{{number}} భాగస్వామ్యం చేయండి"
			},
			reverseAdjustmentModal: {
				title: "సర్దుబాటును తిప్పండి ({{number}})",
				reasonLabel: "తిప్పడానికి కారణం *",
				reasonPlaceholder: "ఉదా., పొరపాటున వేరే కస్టమర్ కింద నమోదైంది",
				confirmLabel: "ఈ సర్దుబాటును తిప్పడానికి నేను ధృవీకరిస్తున్నాను.",
				submitting: "తిప్పబడుతోంది...",
				submit: "తిప్పడాన్ని ధృవీకరించండి"
			}
		}
	},
	expensesReports: {
		expenses: {
			status: {
				POSTED: "పోస్ట్ చేయబడింది",
				REVERSED: "తిప్పబడింది"
			},
			formModal: {
				title: "దుకాణం ఖర్చు నమోదు చేయండి",
				validation: {
					selectCategory: "దయచేసి సక్రియ ఖర్చు వర్గాన్ని ఎంచుకోండి.",
					chequeRefRequired: "చెక్కు ఖర్చులకు చెక్కు నంబర్ / బ్యాంక్ రిఫరెన్స్ అవసరం.",
					submitError: "ఖర్చును సేవ్ చేయడం సాధ్యం కాలేదు."
				},
				fields: {
					category: "వర్గం *",
					amount: "మొత్తం (₹) *",
					amountPlaceholder: "ఉదా., 450",
					date: "తేదీ *",
					paidVia: "చెల్లించిన విధానం *",
					vendorLabel: "విక్రేత / గ్రహీత (ఐచ్ఛికం)",
					vendorPlaceholder: "ఉదా., HP పెట్రోల్ పంప్",
					chequeReferenceLabel: "చెక్కు నంబర్ / బ్యాంక్ రిఫరెన్స్ *",
					referenceLabel: "రిఫరెన్స్ # (ఐచ్ఛికం)",
					chequeReferencePlaceholder: "చెక్కు నంబర్ & బ్యాంక్ నమోదు చేయండి...",
					referencePlaceholder: "బిల్లు / UPI రిఫరెన్స్",
					descriptionLabel: "వివరణ / గమనికలు (ఐచ్ఛికం)",
					descriptionPlaceholder: "ఉదా., రూట్ 2 డెలివరీ స్కూటర్ ఇంధనం"
				},
				saving: "సేవ్ అవుతోంది...",
				save: "ఖర్చు సేవ్ చేయండి"
			},
			page: {
				pageTitle: "దుకాణం ఖర్చులు",
				heading: "దుకాణం ఖర్చుల రిజిస్టర్",
				subtitle: "నగదు/UPI ట్రాకింగ్‌తో పాలు కొనుగోలు, ఇంధనం, ప్యాకేజింగ్, అద్దె మరియు ఇతర ఖర్చులను నమోదు చేయండి.",
				errors: {
					initDefaults: "డిఫాల్ట్ ఖర్చు వర్గాలను ప్రారంభించడం సాధ్యం కాలేదు.",
					createCategory: "ఖర్చు వర్గాన్ని సృష్టించడం సాధ్యం కాలేదు.",
					updateCategory: "ఖర్చు వర్గాన్ని అప్‌డేట్ చేయడం సాధ్యం కాలేదు.",
					reverseExpense: "ఖర్చును తిప్పడం సాధ్యం కాలేదు."
				},
				actions: {
					initializing: "ప్రారంభమవుతోంది...",
					loadDefaults: "డిఫాల్ట్ వర్గాలను లోడ్ చేయండి",
					categories: "వర్గాలు",
					exportCsv: "CSV ఎగుమతి చేయండి",
					addExpense: "ఖర్చు జోడించండి"
				},
				kpi: {
					totalPosted: "మొత్తం పోస్ట్ చేసిన ఖర్చులు (ఫిల్టర్ చేసినవి)",
					matchingEntries: "సరిపోలే ఎంట్రీలు",
					activeCategories: "సక్రియ వర్గాలు"
				},
				filters: {
					searchPlaceholder: "ఖర్చు #, విక్రేత, గమనిక శోధించండి...",
					fromDateAria: "ప్రారంభ తేదీ",
					toDateAria: "ముగింపు తేదీ",
					allCategories: "అన్ని వర్గాలు",
					mode: "విధానం",
					bankShort: "బ్యాంక్",
					status: "స్థితి"
				},
				loading: "ఖర్చులు లోడ్ అవుతున్నాయి",
				empty: {
					title: "ఖర్చులు ఏవీ కనుగొనబడలేదు",
					description: "దుకాణం కొనుగోలు, డెలివరీ ఇంధనం, ప్యాకేజింగ్ లేదా యుటిలిటీ ఖర్చులను ఇక్కడ నమోదు చేయండి."
				},
				table: {
					expenseNumber: "ఖర్చు #",
					date: "తేదీ",
					category: "వర్గం",
					vendorDetails: "విక్రేత / వివరాలు",
					mode: "విధానం",
					amount: "మొత్తం",
					status: "స్థితి",
					action: "చర్య",
					reverse: "తిప్పండి"
				},
				pagination: {
					summary: "పేజీ {{page}} / {{totalPages}}",
					previous: "మునుపటి",
					next: "తరువాతి"
				},
				categoriesModal: {
					title: "ఖర్చు వర్గాలను నిర్వహించండి",
					newPlaceholder: "కొత్త కస్టమ్ వర్గం పేరు...",
					add: "జోడించండి",
					missingPrompt: "ప్రామాణిక డెయిరీ వర్గాలు లేవా?",
					loading: "లోడ్ అవుతోంది...",
					loadDefaults: "డిఫాల్ట్ వర్గాలను లోడ్ చేయండి",
					rename: "పేరు మార్చండి",
					deactivate: "నిష్క్రియం చేయండి",
					activate: "సక్రియం చేయండి"
				},
				reverseModal: {
					title: "ఖర్చును తిప్పండి ({{number}})",
					reasonLabel: "తిప్పడానికి కారణం *",
					reasonPlaceholder: "ఉదా., డూప్లికేట్ ఇంధన బిల్లు ఎంట్రీ",
					confirmLabel: "ఈ ఖర్చు ఎంట్రీని తిప్పడానికి నేను ధృవీకరిస్తున్నాను.",
					submitting: "తిప్పబడుతోంది...",
					submit: "తిప్పడాన్ని ధృవీకరించండి"
				}
			}
		},
		reports: {
			pageTitle: "ఆర్థిక నివేదికలు & సమన్వయం",
			exportCsv: "CSV ఎగుమతి చేయండి",
			customerFallback: "కస్టమర్",
			fulfilmentFilterAria: "అందజేత విధానం ద్వారా ఫిల్టర్ చేయి",
			fulfilmentModes: {
				ALL: "అన్ని అందజేత విధానాలు",
				HOME_DELIVERY: "హోమ్ డెలివరీ",
				STORE_PICKUP: "స్టోర్ పికప్",
				MIXED: "మిశ్రమం (హోమ్ + పికప్)"
			},
			tabs: {
				billing: "బిల్లింగ్ సారాంశం",
				"fulfilment-operations": "అందజేత & నిర్వహణ",
				"outstanding-dues": "బాకీలు",
				collections: "వసూళ్లు",
				advances: "అడ్వాన్స్‌లు",
				expenses: "ఖర్చులు",
				"cash-movement": "నగదు ప్రవాహం",
				unbilled: "బిల్ కాని డెలివరీలు",
				"opening-balances": "ప్రారంభ బ్యాలెన్స్‌లు",
				reconciliation: "సమన్వయ తనిఖీ"
			},
			simplified: {
				moreReportsShow: "మరిన్ని అకౌంటింగ్ నివేదికలు ({{count}})",
				moreReportsHide: "అకౌంటింగ్ నివేదికలు దాచండి"
			},
			billing: {
				heading: "నెలవారీ బిల్లింగ్ సారాంశం",
				loading: "నివేదిక లోడ్ అవుతోంది",
				loadError: "నెలవారీ బిల్లింగ్ సారాంశాన్ని లోడ్ చేయడం సాధ్యం కాలేదు.",
				postedBills: "పోస్ట్ చేసిన బిల్లులు",
				voidedBills: "రద్దు (వాయిడ్) బిల్లులు",
				totalBilled: "మొత్తం బిల్ అయినది",
				collectedApplied: "వసూలు / వర్తింపజేసినది",
				remainingDue: "మిగిలిన బాకీ",
				homeDeliverySubtotal: "హోమ్ డెలివరీ ఛార్జీలు",
				storePickupSubtotal: "స్టోర్ పికప్ ఛార్జీలు",
				mixedInvoices: "మిశ్రమ బిల్లులు",
				invoicesCountSub: "{{count}} హోమ్-మాత్రమే బిల్లులు",
				pickupMixedCountSub: "{{pickup}} పికప్-మాత్రమే · {{mixed}} మిశ్రమం",
				emptyTitle: "{{month}} కోసం నెలవారీ బిల్లులు లేవు",
				emptyDescription: "ఈ బిల్లింగ్ నెల కోసం రూపొందించబడిన బిల్లులు ఇక్కడ కనిపిస్తాయి.",
				table: {
					billNumber: "బిల్లు #",
					customer: "కస్టమర్",
					fulfilment: "అందజేత విధానం",
					total: "మొత్తం",
					remaining: "మిగిలినది",
					status: "స్థితి"
				}
			},
			operations: {
				heading: "అందజేత & రోజువారీ నిర్వహణ నివేదిక",
				subtitle: "హోమ్ డెలివరీ + స్టోర్ పికప్ పరిమాణాలు, కస్టమర్ సబ్‌స్క్రిప్షన్‌లు, సిబ్బంది పనితీరు మరియు పెండింగ్/తీసుకోని అంశాలు.",
				loading: "అందజేత నిర్వహణ నివేదిక లోడ్ అవుతోంది",
				loadError: "అందజేత నిర్వహణ నివేదికను లోడ్ చేయడం సాధ్యం కాలేదు.",
				shiftFilterAria: "షిఫ్ట్ ద్వారా ఫిల్టర్ చేయి",
				searchPlaceholder: "కస్టమర్ లేదా ఉత్పత్తి శోధించండి...",
				noRecords: "ఎంచుకున్న ఫిల్టర్‌లకు నిర్వహణ రికార్డులు ఏవీ కనుగొనబడలేదు.",
				shifts: {
					ALL: "అన్ని షిఫ్ట్‌లు",
					MORNING: "ఉదయం",
					EVENING: "సాయంత్రం"
				},
				homeSummaryCard: "హోమ్ డెలివరీలు (పూర్తయినవి / షెడ్యూల్)",
				homeSummarySub: "{{pending}} పెండింగ్ · {{notDeliv}} డెలివరీ కాలేదు",
				pickupSummaryCard: "స్టోర్ పికప్‌లు (తీసు+పాక్షికం / షెడ్యూల్)",
				pickupSummarySub: "{{partial}} పాక్షికం · {{pending}} పెండింగ్ · {{notColl}} తీసుకోలేదు",
				supplyValueCard: "పాల సరఫరా విలువ (నగదు కాదు)",
				supplyValueSub: "హోమ్ {{home}} · పికప్ {{pickup}}",
				subsModeCard: "యాక్టివ్ & పాజ్ సబ్‌స్క్రిప్షన్‌లు",
				subsModeSub: "{{home}} హోమ్ · {{pickup}} పికప్ · {{hybrid}} హైబ్రిడ్",
				productConsumptionTitle: "ఉత్పత్తి వినియోగం & పరిమాణాలు (అదనం చేర్చబడింది, రెండుసార్లు లెక్కించబడదు)",
				dailySeriesTitle: "రోజువారీ అందజేత వివరాలు",
				employeeActivityTitle: "సిబ్బంది డెలివరీ & పికప్ కార్యకలాపం (ఆర్థికేతర)",
				pendingUncollectedTitle: "పెండింగ్, రద్దు & తీసుకోని అంశాలు",
				subscriptionModesTitle: "అందజేత విధానం వారీగా కస్టమర్ సబ్‌స్క్రిప్షన్‌లు",
				cols: {
					product: "ఉత్పత్తి",
					scheduled: "షెడ్యూల్",
					homeDelivered: "హోమ్ డెలివరీ",
					pickupCollected: "పికప్ తీసుకున్నది",
					combinedActual: "మొత్తం వాస్తవం",
					extraIncluded: "చేర్చిన అదనం",
					uncollectedCancelled: "మిస్ / రద్దు",
					supplyValue: "సరఫరా విలువ",
					date: "తేదీ",
					homeCounts: "హోమ్ (పూర్తి/షెడ్యూల్)",
					pickupCounts: "పికప్ (తీసు/షెడ్యూల్ (పాక్షికం))",
					pendingExcCanc: "పెండింగ్ / మిస్ / రద్దు",
					staff: "సిబ్బంది సభ్యుడు",
					responsibility: "బాధ్యత",
					homeActivity: "హోమ్ కార్యకలాపం",
					pickupActivity: "పికప్ కార్యకలాపం",
					totalActions: "మొత్తం చర్యలు",
					pendingQty: "పెండింగ్ / తగ్గుదల పరిమాణం",
					qtyShift: "పరిమాణం & షిఫ్ట్"
				}
			},
			dues: {
				heading: "బాకీ ఉన్న మొత్తం & వయస్సు వివరాలు",
				subtitle: "గడువు తేదీ వయస్సు వర్గాల వారీగా ఓపెన్ కస్టమర్ రాబడులు.",
				loading: "బాకీల నివేదిక లోడ్ అవుతోంది",
				loadError: "బాకీల నివేదికను లోడ్ చేయడం సాధ్యం కాలేదు.",
				aging: {
					openingDues: "ప్రారంభ బాకీలు",
					notYetDue: "ఇంకా గడువు కాలేదు",
					overdue1to30: "1–30 రోజులు",
					overdue31to60: "31–60 రోజులు",
					overdue61to90: "61–90 రోజులు",
					overdueOver90: ">90 రోజులు"
				},
				table: {
					customer: "కస్టమర్",
					openingDue: "ప్రారంభ బాకీ",
					notYetDue: "ఇంకా గడువు కాలేదు",
					overdue: "గడువు దాటినది",
					netDue: "నికర బాకీ",
					action: "చర్య"
				},
				daysShort: "({{days}} రోజులు)",
				statement: "స్టేట్‌మెంట్",
				remind: "గుర్తు చేయండి",
				reminderHint: "చెల్లింపు రిమైండర్ · {{name}}"
			},
			collections: {
				heading: "వసూళ్ల వివరణ",
				loading: "వసూళ్ల నివేదిక లోడ్ అవుతోంది",
				loadError: "వసూళ్ల నివేదికను లోడ్ చేయడం సాధ్యం కాలేదు.",
				totalCollected: "మొత్తం వసూలు",
				previousDues: "గత నెల / ప్రారంభ బాకీలు",
				currentDues: "ప్రస్తుత కాలపు బాకీలు",
				advanceUnapplied: "అడ్వాన్స్ / కేటాయించనిది",
				receiptsCount: "{{count}} రసీదులు"
			},
			advances: {
				heading: "కస్టమర్ అడ్వాన్స్ బ్యాలెన్స్‌లు",
				subtitle: "రాబోయే బిల్లులు లేదా రీఫండ్‌ల కోసం అందుబాటులో ఉన్న కేటాయించని అడ్వాన్స్ క్రెడిట్ ఉన్న కస్టమర్లు.",
				loading: "అడ్వాన్స్ నివేదిక లోడ్ అవుతోంది",
				loadError: "కస్టమర్ అడ్వాన్స్ నివేదికను లోడ్ చేయడం సాధ్యం కాలేదు.",
				totalLiability: "మొత్తం అడ్వాన్స్ బాధ్యత:",
				customersCount: "({{count}} కస్టమర్లు)",
				table: {
					customer: "కస్టమర్",
					unappliedAdvance: "కేటాయించని అడ్వాన్స్",
					sources: "మూలాలు",
					action: "చర్య"
				},
				promoTag: " [ప్రమోషనల్ / నాన్-రీఫండబుల్]",
				statement: "స్టేట్‌మెంట్",
				notify: "తెలియజేయండి",
				advanceHint: "అడ్వాన్స్ అప్‌డేట్ · {{name}}"
			},
			expensesSummary: {
				heading: "ఖర్చుల సారాంశం",
				loading: "ఖర్చుల నివేదిక లోడ్ అవుతోంది",
				loadError: "ఖర్చుల నివేదికను లోడ్ చేయడం సాధ్యం కాలేదు.",
				totalPosted: "మొత్తం పోస్ట్ చేసిన ఖర్చులు:",
				entriesCount: "({{count}} ఎంట్రీలు)",
				byCategory: "వర్గం వారీగా",
				byMethod: "చెల్లింపు విధానం వారీగా"
			},
			cashMovement: {
				heading: "నగదు & UPI రాబడి / చెల్లింపు ప్రవాహం",
				loading: "నగదు ప్రవాహం లోడ్ అవుతోంది",
				loadError: "నగదు ప్రవాహ నివేదికను లోడ్ చేయడం సాధ్యం కాలేదు.",
				totalInflow: "మొత్తం రాబడి",
				expensesOutflow: "ఖర్చుల వ్యయం",
				refundsOutflow: "రీఫండ్‌ల వ్యయం",
				netMovement: "నికర నమోదైన నగదు ప్రవాహం (లాభం కాదు)",
				table: {
					paymentMode: "చెల్లింపు విధానం",
					inflow: "రాబడి",
					outflow: "వ్యయం",
					net: "నికర"
				}
			},
			unbilled: {
				heading: "బిల్ కాని డెలివరీ అంశాలు",
				loading: "బిల్ కాని డెలివరీలు లోడ్ అవుతున్నాయి",
				loadError: "బిల్ కాని డెలివరీల నివేదికను లోడ్ చేయడం సాధ్యం కాలేదు.",
				billableUnbilled: "బిల్ చేయదగినవి (బిల్ కానివి)",
				itemsCount: "{{count}} అంశాలు",
				preCutoverExcluded: "కటాఫ్-పూర్వం మినహాయించబడినవి",
				totalUnlocked: "మొత్తం అన్‌లాక్ అయినవి",
				fulfilmentSplit: "హోమ్ {{home}} · పికప్ {{pickup}}",
				table: {
					dateShift: "తేదీ / షిఫ్ట్",
					customer: "కస్టమర్",
					product: "ఉత్పత్తి",
					cutover: "కటాఫ్",
					amount: "మొత్తం"
				},
				preCutoverBadge: "కటాఫ్-పూర్వం",
				billableBadge: "బిల్ చేయదగినది"
			},
			openingBalances: {
				heading: "ప్రారంభ బ్యాలెన్స్ సమీక్ష & సురక్షిత లెడ్జర్ దిగుమతి",
				subtitle: "కటాఫ్-పూర్వ డెలివరీ అతివ్యాప్తిని తనిఖీ చేస్తూ కస్టమర్ ప్రారంభ బాకీలు/అడ్వాన్స్‌లను లెడ్జర్‌లో సురక్షితంగా ప్రారంభిస్తుంది.",
				importSuccess: "{{initialized}} ప్రారంభ బ్యాలెన్స్(లు) లెడ్జర్‌లోకి దిగుమతి చేయబడ్డాయి ({{skipped}} దాటవేయబడ్డాయి).",
				importError: "ప్రారంభ బ్యాలెన్స్‌లను ప్రారంభించడం సాధ్యం కాలేదు.",
				loading: "ప్రారంభ బ్యాలెన్స్‌లు సమీక్షించబడుతున్నాయి",
				loadError: "ప్రారంభ బ్యాలెన్స్ సమీక్షను లోడ్ చేయడం సాధ్యం కాలేదు.",
				pendingDues: "పెండింగ్ బాకీలు",
				pendingAdvances: "పెండింగ్ అడ్వాన్స్‌లు",
				customersCount: "{{count}} కస్టమర్లు",
				alreadyImported: "ఇప్పటికే దిగుమతి అయినవి",
				preCutoverOverlaps: "కటాఫ్-పూర్వ అతివ్యాప్తులు",
				confirmCheckbox: "నేను ప్రారంభ బ్యాలెన్స్ జాబితా మరియు కటాఫ్-పూర్వ పరిమితులను ({{convention}}) సమీక్షించాను మరియు పెండింగ్ బ్యాలెన్స్‌లను లెడ్జర్‌లోకి దిగుమతి చేయడానికి ధృవీకరిస్తున్నాను.",
				importing: "దిగుమతి అవుతోంది...",
				initializeButton: "ప్రారంభ బ్యాలెన్స్‌లను దిగుమతి చేయండి",
				table: {
					customer: "కస్టమర్",
					type: "రకం",
					amount: "మొత్తం",
					asOfDate: "తేదీ నాటికి",
					status: "స్థితి"
				},
				types: {
					DUE: "బాకీ",
					ADVANCE: "అడ్వాన్స్",
					NONE: "ఏదీ లేదు"
				},
				statusImported: "దిగుమతి అయింది ({{entry}})",
				statusDoneFallback: "పూర్తయింది",
				statusPendingOverlap: "పెండింగ్ · {{count}} కటాఫ్-పూర్వం",
				statusPendingImport: "దిగుమతి పెండింగ్‌లో ఉంది"
			},
			reconciliation: {
				heading: "ఆర్థిక స్థిరత్వం & సమన్వయ తనిఖీ",
				subtitle: "కస్టమర్ లెడ్జర్‌లు, బిల్లులు, కేటాయింపులు, రీఫండ్‌లు మరియు లాక్ చేయబడిన డెలివరీలను పోల్చే రీడ్-ఓన్లీ ఆడిట్.",
				rerunButton: "తనిఖీ మళ్ళీ అమలు చేయండి",
				loading: "ఆర్థిక స్థిరత్వ తనిఖీలు అమలవుతున్నాయి",
				loadError: "ఆర్థిక సమన్వయ తనిఖీని అమలు చేయడం సాధ్యం కాలేదు.",
				healthy: "అన్ని ఆర్థిక స్థిరత్వ తనిఖీలు శుభ్రంగా పాస్ అయ్యాయి.",
				unhealthy: "{{errors}} లోపం(లు) మరియు {{warnings}} హెచ్చరిక(లు) కనుగొనబడ్డాయి.",
				checkedSummary: "{{customers}} కస్టమర్లు · {{invoices}} బిల్లులు · {{payments}} చెల్లింపులు · {{deliveries}} లాక్ చేసిన డెలివరీలు తనిఖీ చేయబడ్డాయి"
			}
		}
	}
};
export { financeTe as default };
