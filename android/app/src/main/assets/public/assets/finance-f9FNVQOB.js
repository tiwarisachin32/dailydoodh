// src/i18n/locales/hi-IN/finance.ts
var financeHi = {
	invoices: {
		eligibility: {
			READY: "बिल के लिए तैयार",
			ALREADY_INVOICED: "बिल बन चुका",
			SUPPLEMENTAL_CANDIDATE: "पूरक बिल तैयार",
			BLOCKED_PENDING: "रुका (लंबित डिलीवरी)",
			BLOCKED_UNRESOLVED_RATE: "रुका (दर उपलब्ध नहीं)",
			DEFAULT: "बिल योग्य डिलीवरी नहीं"
		},
		periodStatus: {
			OPEN: "खुला",
			CLOSED: "बंद"
		},
		jobStatus: {
			PENDING: "लंबित",
			RUNNING: "प्रगति में",
			COMPLETED: "पूर्ण",
			PARTIAL: "आंशिक",
			FAILED: "विफल"
		},
		jobItemStatus: {
			GENERATED: "निर्मित",
			ALREADY_GENERATED: "पहले से बिलित",
			SKIPPED: "छोड़ा गया",
			FAILED: "विफल",
			BLOCKED: "अवरुद्ध"
		},
		invoiceStatus: {
			POSTED: "पोस्ट किया गया",
			VOIDED: "रद्द (वॉइड)",
			DRAFT: "ड्राफ्ट"
		},
		paymentStatus: {
			PAID: "भुगतान पूर्ण",
			PARTIALLY_PAID: "आंशिक भुगतान",
			UNPAID: "बकाया",
			VOIDED: "रद्द (वॉइड)"
		},
		allocationStatus: {
			ACTIVE: "सक्रिय",
			REVERSED: "पलटा गया",
			UNALLOCATED: "गैर-आवंटित"
		},
		creditSourceType: {
			PAYMENT: "भुगतान",
			ADVANCE_CREDIT: "एडवांस क्रेडिट",
			OPENING_ADVANCE: "प्रारंभिक एडवांस",
			CREDIT_ADJUSTMENT: "क्रेडिट समायोजन"
		},
		monthly: {
			pageTitle: "मासिक बिल और चालान",
			controls: {
				billingMonthLabel: "बिलिंग माह (IST कैलेंडर माह)",
				dateRangeSummary: "{{start}} से {{end}} ({{days}} दिन)",
				periodStatusPrefix: "अवधि {{status}}",
				monthCompleted: "पूर्ण माह (बिल पोस्टिंग अनुमत)",
				monthInProgress: "चालू माह (केवल प्रीव्यू)",
				exportCsv: "CSV निर्यात करें",
				bulkGenerateDisabledTitle: "कैलेंडर माह पूरा होने के बाद बल्क बिल जनरेशन सक्षम होता है।",
				bulkGenerateEnabledTitle: "एक साथ मासिक बिल बनाएं",
				bulkGenerate: "बल्क बिल बनाएं",
				closePeriod: "अवधि बंद करें",
				reopenPeriod: "अवधि फिर से खोलें"
			},
			simplified: {
				guidedTitle: "मासिक बिलिंग वर्कफ़्लो",
				guidedSubtitle: "तैयार ग्राहकों का प्रीव्यू देखने, अवरोध हल करने और मासिक बिल बनाने के लिए 3 आसान चरण अपनाएं।",
				step1Title: "1. बिलिंग माह चुनें",
				step2Title: "2. पात्र ग्राहक व राशि प्रीव्यू करें",
				step3Title: "3. बिल निर्माण की पुष्टि करें",
				step3Helper: "बिल स्रोत डिलीवरी से लॉक रहते हैं और सटीक पैसे गणना का उपयोग करते हैं।",
				previewEligibleBtn: "पात्र ग्राहकों की समीक्षा करें",
				periodClosedNote: "यह बिलिंग अवधि बंद हो चुकी है।",
				readOnlyNote: "केवल-पठनीय सब्सक्रिप्शन मोड।",
				blockersTitle: "बिलिंग अवरोधों पर ध्यान आवश्यक है",
				showBlockedPendingBtn: "लंबित आइटम देखें ({{count}})",
				showBlockedRateBtn: "अधूरी दरें देखें ({{count}})",
				blockersBreakdown: "{{pending}} लंबित डिलीवरी आइटम · {{missingRate}} आइटम की उत्पाद दर गायब है",
				advancedPeriodShow: "अधिक बिलिंग टूल",
				advancedPeriodHide: "अतिरिक्त टूल छिपाएं",
				readinessShow: "ग्राहक-वार सूची देखें ({{count}})",
				readinessHide: "ग्राहक सूची छिपाएं",
				readinessCompactMeta: "{{ready}} तैयार · {{billed}} बिलित · {{blocked}} अवरुद्ध",
				bulkDownloadShow: "बल्क PDF / ZIP डाउनलोड",
				bulkDownloadHide: "बल्क डाउनलोड छिपाएं"
			},
			feedback: {
				periodClosed: "बिलिंग अवधि {{month}} सफलतापूर्वक बंद हो गई।",
				periodCloseError: "बिलिंग अवधि बंद नहीं हो सकी।",
				periodReopened: "बिलिंग अवधि {{month}} फिर से खोली गई।",
				periodReopenError: "बिलिंग अवधि फिर से नहीं खोली जा सकी।",
				batchRetried: "बैच {{jobNumber}} पुनः चलाया गया: {{generated}} बने, {{failed}} विफल।",
				batchRetryError: "बल्क बिलिंग कार्य पुनः नहीं चलाया जा सका।",
				pdfDownloadError: "मासिक बिल PDF डाउनलोड नहीं हो सका।"
			},
			summary: {
				loading: "{{month}} बिलिंग सारांश लोड हो रहा है...",
				loadError: "मासिक बिलिंग सारांश लोड नहीं हो सका।",
				kpi: {
					readyToBill: "बिल के लिए तैयार",
					supplementalCount: "{{count}} पूरक",
					postedBills: "पोस्ट किए गए बिल",
					customersBilled: "{{count}} ग्राहकों के बिल बने",
					blockedItems: "रुके हुए आइटम",
					blockedBreakdown: "{{pending}} लंबित · {{missing}} दरें अनुपलब्ध",
					unbilledDelivered: "बिना बिल वाली डिलीवरी",
					preCutoverExcl: "{{count}} कटऑफ से पहले छोड़े गए",
					totalBilled: "कुल बिल राशि",
					postedBillsSub: "{{month}} पोस्ट किए गए बिल"
				},
				completenessError: "मासिक डिलीवरी पूर्णता सत्यापित नहीं हो सकी।",
				missingTitle: "{{month}} में {{count}} अपेक्षित डिलीवरी प्रविष्टियाँ अनुपस्थित हैं ({{date}} तक जाँचा गया)",
				reconcileDeliveriesLink: "दैनिक डिलीवरी मिलाएं",
				missingBodyPrefix: "जब तक छूटी हुई तारीखें जनरेट या रद्द नहीं की जातीं, प्रभावित ग्राहकों के लिए मासिक बिल और अवधि बंद करना अवरुद्ध रहेगा:",
				missingMoreSuffix: " +{{count}} और"
			},
			readiness: {
				title: "ग्राहक बिलिंग तैयारी ({{month}})",
				subtitle: "बिल पोस्ट करने या पूरक बिल बनाने से पहले कैलेंडर माह के आइटम-वार योग देखें।",
				searchPlaceholder: "ग्राहक खोजें...",
				filters: {
					ALL: "सभी स्थितियाँ",
					READY: "बिल के लिए तैयार",
					SUPPLEMENTAL_CANDIDATE: "पूरक बिल तैयार",
					ALREADY_INVOICED: "पहले से बिलित",
					BLOCKED_PENDING: "लंबित से अवरुद्ध",
					BLOCKED_UNRESOLVED_RATE: "अज्ञात दर से अवरुद्ध"
				},
				loading: "माह की बिलिंग तैयारी जाँची जा रही है",
				loadError: "बिलिंग तैयारी लोड नहीं हो सकी।",
				emptyTitle: "इस माह के लिए कोई मिलान करने वाली ग्राहक गतिविधि नहीं",
				emptyDescription: "अपनी खोज साफ़ करें या कोई अन्य बिलिंग माह चुनें।",
				table: {
					customer: "ग्राहक",
					status: "स्थिति",
					deliveredBlocked: "डिलीवर / अवरुद्ध",
					unbilledValue: "गैर-बिलित मूल्य",
					regularBill: "नियमित बिल",
					actions: "कार्रवाई"
				},
				preCutoverRow: "{{count}} कटऑफ पूर्व छोड़े गए",
				unbilledRow: "{{count}} गैर-बिलित",
				blockedRow: "{{pending}} लंबित · {{noRate}} दर नहीं",
				viewBill: "बिल देखें",
				suppSuffix: "+{{count}} पूरक",
				previewBill: "प्रीव्यू / बिल",
				preview: "प्रीव्यू",
				pdfBtn: "PDF",
				saveBtn: "सेव",
				savingBtn: "...",
				downloadPdfAria: "{{target}} के लिए PDF डाउनलोड करें",
				shareTitleHint: "{{target}} शेयर करें",
				shareWhatsappAria: "{{target}} को WhatsApp पर शेयर करें",
				whatsappBtn: "WhatsApp",
				supplementalBtn: "पूरक बिल"
			},
			bulkJobs: {
				loadError: "बल्क बिलिंग रन लोड नहीं हो सके।",
				title: "बल्क बिलिंग रन ({{month}})",
				stats: "चयनित {{selected}} · निर्मित {{generated}} · पहले से बिलित {{already}} · छोड़े गए {{skipped}} · विफल {{failed}}",
				remainingSuffix: " · शेष {{count}}",
				resumeBatch: "बैच फिर शुरू करें"
			},
			ledger: {
				title: "बिल खाता बही (लेजर)",
				monthOnly: "केवल {{month}}",
				overdueOnly: "केवल अतिदेय",
				docStatus: {
					ALL: "सभी दस्तावेज़ स्थिति",
					POSTED: "पोस्टेड",
					VOIDED: "रद्द (वॉइड)"
				},
				paymentStatus: {
					ALL: "सभी भुगतान स्थिति",
					UNPAID: "बकाया",
					PARTIALLY_PAID: "आंशिक भुगतान",
					PAID: "भुगतान पूर्ण"
				},
				searchPlaceholder: "बिल # या ग्राहक खोजें...",
				loading: "बिल लोड हो रहे हैं",
				loadError: "बिल लेजर लोड नहीं हो सका।",
				emptyTitle: "कोई बिल नहीं मिला",
				emptyDescription: "फ़िल्टर बदलें या ऊपर दी गई ग्राहक बिलिंग तैयारी से मासिक बिल बनाएं।",
				bulkDownload: {
					selectedCount: "{{count}} चयनित",
					limitMeta: "(प्रति डाउनलोड अधिकतम {{limit}} · {{total}} मिलान)",
					deselectPage: "पेज अचयनित करें",
					selectPage: "पेज चुनें",
					selecting: "चयन हो रहा है...",
					selectFirstFiltered: "पहले {{limit}} फ़िल्टर किए चुनें",
					selectAllFiltered: "सभी फ़िल्टर किए चुनें ({{total}})",
					generatingCombinedPdf: "संयुक्त PDF बन रहा है...",
					downloadCombinedPdf: "संयुक्त PDF डाउनलोड करें",
					preparingZip: "ZIP तैयार हो रहा है...",
					downloadZip: "ZIP डाउनलोड करें (अलग-अलग PDF)",
					limitWarning: "आपने {{count}} बिल चुने हैं, जो एक बैच की {{limit}} सीमा से अधिक है। बैच में डाउनलोड करने के लिए {{limit}} तक कम करें या फ़िल्टर सीमित करें।",
					trimToLimit: "{{limit}} तक सीमित करें",
					dismissMsgAria: "डाउनलोड संदेश हटाएं",
					noMatchingNotice: "वर्तमान फ़िल्टर के लिए कोई मिलान बिल नहीं मिला।",
					partialSelectedNotice: "{{total}} मिलान बिलों में से पहले {{selected}} चुने गए (प्रति डाउनलोड अधिकतम {{limit}})। बाकी के लिए फ़िल्टर संकीर्ण करें या अगले पेज पर जाएं।",
					allSelectedNotice: "सभी {{count}} मिलान बिल चुने गए।",
					trimmedNotice: "चयन को अधिकतम {{limit}} बिलों के बैच तक सीमित किया गया।",
					selectFilteredError: "फ़िल्टर किए गए बिल चुने नहीं जा सके।",
					downloadedSuccess: "{{filename}} डाउनलोड हो गया ({{count}} बिल)।",
					cancelledNotice: "बल्क बिल डाउनलोड रद्द किया गया।",
					downloadError: "चयनित बिल डाउनलोड नहीं हो सके।"
				},
				table: {
					selectPageAria: "इस पेज के सभी बिल चुनें",
					billHash: "बिल #",
					customer: "ग्राहक",
					month: "माह",
					dueDate: "देय तिथि",
					total: "कुल राशि",
					remaining: "शेष राशि",
					status: "स्थिति",
					actions: "कार्रवाई",
					selectInvoiceAria: "{{customer}} के लिए बिल {{bill}} चुनें",
					customerFallback: "ग्राहक",
					supplementalType: "पूरक बिल",
					monthlyBillType: "मासिक बिल",
					daysOverdue: "{{days}} दिन अतिदेय",
					partialShort: "आंशिक",
					previewPdfBtn: "PDF देखें",
					printAria: "A4 प्रिंट करें {{bill}}",
					printBtn: "प्रिंट",
					dueMobile: "देय {{date}}",
					partialWithAmt: "आंशिक ({{amount}})",
					unpaidWithAmt: "बकाया ({{amount}})",
					openBill: "बिल खोलें",
					pagination: "पेज {{page}} / {{totalPages}} ({{total}} बिल)",
					previous: "पिछला",
					next: "अगला"
				}
			},
			closeModal: {
				title: "बिलिंग अवधि बंद करें ({{month}})",
				descriptionPrefix: "बंद करने से निम्न अवधि के लिए डिलीवरी, दरें, बिल और वित्तीय संपादन लॉक हो जाते हैं:",
				descriptionSuffix: "यदि कोई लंबित डिलीवरी, छूटी हुई अपेक्षित डिलीवरी, अधूरे बल्क बिल कार्य, अनुपलब्ध दरें, गैर-बिलित डिलीवरी या वित्तीय मिलान त्रुटियां शेष हैं, तो यह सुरक्षित रूप से रुक जाएगा।",
				notesLabel: "समापन नोट्स (वैकल्पिक)",
				notesPlaceholder: "उदा., मासिक खाते सत्यापित और बंद",
				confirmLabel: "मैं पुष्टि करता/करती हूँ कि {{month}} की बिलिंग पूरी है और बंद करने के लिए तैयार है।",
				closing: "बंद हो रहा है...",
				submit: "अवधि बंद करें"
			},
			reopenModal: {
				title: "बिलिंग अवधि फिर से खोलें ({{month}})",
				reasonLabel: "फिर से खोलने का कारण *",
				reasonPlaceholder: "उदा., ग्राहक डिलीवरी में बाद का सुधार आवश्यक",
				reopening: "फिर से खुल रहा है...",
				submit: "अवधि फिर से खोलें"
			}
		},
		detail: {
			pageTitleFallback: "मासिक दूध बिल",
			backToBills: "मासिक बिल पर वापस जाएं",
			previewPdf: "PDF देखें",
			downloadPdf: "PDF डाउनलोड करें",
			printA4: "A4 प्रिंट करें",
			shareTitleHint: "{{bill}} शेयर करें",
			shareWhatsapp: "WhatsApp से भेजें",
			reminderTitleHint: "भुगतान अनुस्मारक · {{name}}",
			remindDue: "बकाया याद दिलाएं",
			recordPayment: "भुगतान दर्ज करें",
			supplementalBillBtn: "पूरक बिल ({{count}})",
			voidBillBtn: "बिल रद्द (वॉइड) करें",
			reissuing: "पुनः जारी हो रहा है...",
			reissueReplacement: "प्रतिस्थापन बिल जारी करें",
			loading: "बिल विवरण लोड हो रहा है",
			loadError: "बिल लोड नहीं हो सका।",
			voidError: "बिल रद्द (वॉइड) नहीं हो सका।",
			reissueError: "प्रतिस्थापन बिल जारी नहीं हो सका।",
			pdfDownloadError: "मासिक बिल PDF डाउनलोड नहीं हो सका।",
			activeAllocationsNotePrefix: "नोट: इस बिल में {{amount}} के सक्रिय आवंटन हैं। बिल रद्द करने से पहले जुड़े भुगतान आवंटन को अन-आवंटित या रिवर्स करें",
			openPaymentReceipt: "भुगतान रसीद खोलें",
			voidedBannerBadge: "रद्द (वॉइड) बिल",
			voidedByOwnerFallback: "दुकान मालिक द्वारा रद्द",
			supplementalMilkBill: "पूरक दूध बिल",
			monthlyMilkBill: "मासिक दूध बिल",
			draftVoided: "ड्राफ्ट / रद्द",
			monthMeta: "माह: {{month}}",
			issueDueMeta: "जारी: {{issue}} · देय: {{due}}",
			statusMeta: "स्थिति: {{status}}",
			billedTo: "बिल प्राप्तकर्ता",
			deliverySummary: "डिलीवरी सारांश",
			daysVisits: "{{days}} डिलीवरी दिन · {{visits}} विज़िट",
			billedItemsCount: "{{count}} बिलित डिलीवरी आइटम",
			linesTable: {
				itemDescription: "आइटम / विवरण",
				qty: "मात्रा",
				rate: "दर",
				amount: "राशि",
				deliveryItemsSub: "{{count}} डिलीवरी आइटम"
			},
			paymentInstructions: "भुगतान निर्देश",
			upiPrefix: "UPI: {{upiId}}",
			totals: {
				deliverySubtotal: "डिलीवरी उप-योग",
				additionalCharge: "अतिरिक्त शुल्क",
				discount: "छूट",
				currentBillTotal: "वर्तमान बिल कुल",
				previousUnpaidDues: "पिछला बकाया (जारी करते समय)",
				advanceCreditApplied: "जारी करते समय लागू एडवांस क्रेडिट",
				remainingBalance: "इस बिल पर शेष बकाया"
			},
			linkedSupplemental: "जुड़े हुए पूरक बिल",
			allocations: {
				title: "भुगतान और क्रेडिट आवंटन ({{count}})",
				empty: "इस बिल पर अभी तक कोई भुगतान या क्रेडिट आवंटन लागू नहीं हुआ है।",
				date: "तिथि",
				source: "स्रोत",
				amount: "राशि",
				status: "स्थिति",
				paymentReceipt: "भुगतान रसीद"
			},
			sourceDeliveries: {
				title: "बिलित डिलीवरी आइटम ({{count}})",
				hideItems: "आइटम छिपाएं",
				showAllItems: "सभी आइटम दिखाएं",
				dateShift: "तिथि / शिफ्ट",
				product: "उत्पाद",
				type: "प्रकार",
				deliveredQty: "डिलीवर मात्रा",
				amount: "राशि",
				extraOrder: "अतिरिक्त ऑर्डर",
				recurring: "नियमित"
			},
			auditTrail: "वित्तीय ऑडिट इतिहास",
			voidModal: {
				title: "बिल रद्द करें ({{bill}})",
				description: "रद्द करने से जुड़ी हुई डिलीवरी अनलॉक हो जाती हैं और लेजर में रिवर्सिंग प्रविष्टि दर्ज होती है। इसके तुरंत बाद आप प्रतिस्थापन बिल जारी कर सकते हैं।",
				reasonLabel: "रद्द करने का कारण *",
				reasonPlaceholder: "उदा., छूटी हुई छूट या गलत डिलीवरी मात्रा सुधारी गई",
				confirmLabel: "मैं इस मासिक दूध बिल को रद्द करने की पुष्टि करता/करती हूँ।",
				voiding: "रद्द हो रहा है...",
				confirmVoid: "रद्द करना पक्का करें"
			}
		},
		bulkModal: {
			title: "बल्क मासिक बिल बनाएं",
			subtitle: "प्रत्येक ग्राहक का बिल स्वतंत्र रूप से सुरक्षित होता है और अवरुद्ध या पहले से बिलित ग्राहक को छोड़ देता है।",
			completedMonthLabel: "पूर्ण बिलिंग माह",
			previewSummaryTitle: "{{month}} के लिए बिलिंग सारांश",
			previewSummaryCounts: "{{eligible}} पात्र ग्राहक · {{blocked}} अवरुद्ध ग्राहक सुरक्षित रूप से छोड़े जाएंगे",
			advancedFiltersToggle: "वैकल्पिक देय तिथि, रूट/कर्मचारी फ़िल्टर और कटऑफ सेटिंग्स",
			dueDateLabel: "देय तिथि (वैकल्पिक)",
			filterRouteLabel: "रूट द्वारा फ़िल्टर करें (वैकल्पिक)",
			allRoutes: "सभी रूट",
			filterEmployeeLabel: "कर्मचारी द्वारा फ़िल्टर करें (वैकल्पिक)",
			allEmployees: "सभी कर्मचारी",
			includePreCutover: "प्रारंभिक शेष कटऑफ तिथि से पहले की डिलीवरी भी शामिल करें",
			generating: "बिल बन रहे हैं...",
			runBulkBilling: "बल्क बिलिंग चलाएं",
			runError: "बल्क मासिक बिलिंग नहीं चलाई जा सकी।",
			retryError: "बैच पुनः नहीं चलाया जा सका।",
			stats: {
				generated: "निर्मित",
				alreadyBilled: "पहले से बिलित",
				skipped: "छोड़े गए",
				failedBlocked: "विफल / अवरुद्ध",
				remaining: "शेष"
			},
			processing: "प्रक्रिया जारी...",
			resumeRemaining: "शेष जारी रखें ({{count}})",
			retryFailed: "विफल आइटम पुनः प्रयास करें",
			newBatch: "नया बैच"
		},
		previewModal: {
			supplementalTitle: "पूरक बिल — {{name}}",
			regularTitle: "मासिक दूध बिल प्रीव्यू — {{name}}",
			subtitle: "बिलिंग माह: {{month}} · पोस्ट होने तक केवल-पठनीय अनुमान",
			billingMonthLabel: "बिलिंग माह",
			dueDateLabel: "देय तिथि (वैकल्पिक)",
			periodCoverage: "अवधि कवरेज",
			coverageSummary: "{{days}} दिन · {{deliveredDays}} डिलीवरी दिन ({{visits}} विज़िट)",
			loading: "बिल प्रीव्यू की गणना हो रही है",
			loadError: "प्रीव्यू की गणना नहीं हो सकी।",
			generateError: "बिल जनरेट नहीं हो सका।",
			preCutoverError: "कटऑफ-पूर्व डिलीवरी शामिल करने से पहले डबल-बिलिंग सुरक्षा की पुष्टि करें और संक्षिप्त कारण लिखें।",
			blockersError: "इस बिल को पोस्ट करने से पहले बिलिंग अवरोधों को हल करें।",
			cannotFinalizeTitle: "अभी बिल अंतिम नहीं किया जा सकता",
			initOpeningBalancesLink: "प्रारंभिक शेष प्रारंभ करें",
			openDailyDeliveriesLink: "दैनिक डिलीवरी खोलें",
			missingDatesSample: "छूटी तारीखों का नमूना:",
			billingNoticesTitle: "बिलिंग सूचनाएं",
			includePreCutoverStrong: "प्रारंभिक शेष कटऑफ तिथि से पहले की डिलीवरी शामिल करें",
			includePreCutoverHelp: "यदि वे पुरानी डिलीवरी पहले से ग्राहक के प्रारंभिक शेष में शामिल हैं, तो इसे अचयनित रहने दें।",
			includePreCutoverItemsAmount: " ({{count}} आइटम, कुल {{amount}})",
			preCutoverDatesPrefix: "कटऑफ-पूर्व तारीखें: {{dates}}",
			confirmPreCutoverLabel: "मैं पुष्टि करता/करती हूँ कि ये कटऑफ-पूर्व डिलीवरी प्रारंभिक शेष में शामिल नहीं थीं।",
			preCutoverReasonLabel: "कटऑफ-पूर्व डिलीवरी शामिल करने का ऑडिट कारण *",
			preCutoverReasonPlaceholder: "उदा., प्रारंभिक शेष में 1–2 अक्टूबर की डिलीवरी शामिल नहीं थी",
			table: {
				itemRateGroup: "आइटम / दर समूह",
				visits: "विज़िट",
				totalQty: "कुल मात्रा",
				rate: "दर",
				amount: "राशि",
				empty: "इस अवधि में कोई पूर्ण अनलॉक डिलीवरी नहीं है।"
			},
			additionalChargeLabel: "अतिरिक्त शुल्क (₹ वैकल्पिक)",
			additionalChargePlaceholder: "उदा., कंटेनर जमा या डिलीवरी शुल्क",
			discountLabel: "बिल छूट (₹ वैकल्पिक)",
			discountPlaceholder: "उदा., खराबी क्रेडिट या राउंडिंग छूट",
			billNotesLabel: "बिल नोट्स (वैकल्पिक)",
			billNotesPlaceholder: "इस बिल पर छपने वाला वैकल्पिक नोट",
			totals: {
				deliveriesSubtotal: "डिलीवरी उप-योग ({{count}} आइटम)",
				additionalCharge: "अतिरिक्त शुल्क",
				discount: "छूट",
				currentBillTotal: "वर्तमान बिल कुल",
				previousUnpaidDues: "पिछला बकाया स्नैपशॉट",
				advanceAutoApplied: "उपलब्ध एडवांस स्वतः लागू",
				projectedNetPayable: "अनुमानित वर्तमान बिल शुद्ध देय"
			},
			posting: "बिल पोस्ट हो रहा है...",
			postSupplemental: "पूरक बिल पोस्ट करें",
			postRegular: "अंतिम रूप दें और बिल पोस्ट करें"
		},
		fulfilment: {
			summaryTitle: "पूर्ति सारांश",
			homeDelivery: "होम डिलीवरी",
			storePickup: "स्टोर पिकअप",
			homeDeliverySubtotal: "होम डिलीवरी उप-योग",
			storePickupSubtotal: "स्टोर पिकअप उप-योग",
			combinedSubtotal: "संयुक्त उप-योग",
			pickupItemsSub: "{{count}} पिकअप आइटम",
			mixedLabel: "मिश्रित: होम डिलीवरी और स्टोर पिकअप",
			includesExtra: "अतिरिक्त {{qty}} शामिल",
			modeCol: "तरीका",
			openDailyPickupsLink: "दैनिक पिकअप खोलें"
		}
	},
	shared: {
		pdfModal: {
			downloadPdf: "PDF डाउनलोड करें",
			printA4: "A4 प्रिंट करें",
			closeAria: "PDF प्रीव्यू बंद करें",
			mobileHintTap: "मोबाइल ब्राउज़र पर",
			mobileHintToSave: "खोलने या सेव करने के लिए ऊपर दिए गए",
			mobileHintCleanly: "पर टैप करें।",
			invoice: {
				defaultTitle: "मासिक बिल",
				title: "{{label}} · A4 PDF",
				ariaLabel: "मासिक बिल PDF प्रीव्यू",
				loadingText: "A4 मासिक बिल PDF बन रहा है...",
				errorTitle: "बिल PDF लोड नहीं हो सका",
				fallbackError: "मासिक बिल PDF लोड नहीं हो सका। कृपया पुनः प्रयास करें।"
			},
			receipt: {
				refundFallback: "रिफंड रसीद",
				paymentFallback: "भुगतान रसीद",
				title: "{{label}} · A4 PDF",
				refundAriaLabel: "रिफंड रसीद PDF प्रीव्यू",
				paymentAriaLabel: "भुगतान रसीद PDF प्रीव्यू",
				refundLoadingText: "A4 रिफंड रसीद PDF बन रहा है...",
				paymentLoadingText: "A4 भुगतान रसीद PDF बन रहा है...",
				refundErrorTitle: "रिफंड रसीद PDF लोड नहीं हो सका",
				paymentErrorTitle: "भुगतान रसीद PDF लोड नहीं हो सका",
				refundFallbackError: "रिफंड रसीद PDF लोड नहीं हो सका। कृपया पुनः प्रयास करें।",
				paymentFallbackError: "भुगतान रसीद PDF लोड नहीं हो सका। कृपया पुनः प्रयास करें।"
			}
		},
		whatsappModal: {
			titleFallback: "WhatsApp से भेजें",
			subtitle: "WhatsApp खोलने से पहले संदेश देखें",
			closeAria: "WhatsApp शेयर विंडो बंद करें",
			loading: "सटीक बकाया और संदेश प्रीव्यू तैयार हो रहा है",
			loadErrorTitle: "WhatsApp शेयर तैयार नहीं हो सका",
			loadErrorFallback: "कृपया पुनः प्रयास करें।",
			noPhoneSaved: "कोई नंबर सहेजा नहीं गया",
			sourceWhatsapp: "WhatsApp #",
			sourceMobile: "मोबाइल #",
			phoneMeta: "wa.me/{{number}} ({{source}})",
			invalidPhone: "अमान्य या अनुपस्थित फोन नंबर",
			phoneErrorDefault: "WhatsApp शेयर करने के लिए ग्राहक का फोन नंबर अमान्य है।",
			phoneUpdateHint: "पहले ग्राहक प्रोफ़ाइल में मोबाइल/WhatsApp नंबर अपडेट करें।",
			cards: {
				originalBillAmount: "मूल बिल राशि",
				remainingOnBill: "बिल पर शेष राशि",
				paymentReceived: "प्राप्त भुगतान",
				refundAmount: "रिफंड राशि",
				periodOpening: "अवधि प्रारंभिक शेष",
				periodClosing: "अवधि अंतिम शेष",
				currentCustomerBalance: "ग्राहक का वर्तमान शेष",
				availableAdvance: "उपलब्ध एडवांस"
			},
			messagePreviewLabel: "संदेश प्रीव्यू (WhatsApp खोलने से पहले संपादन योग्य)",
			resetMessage: "संदेश रीसेट करें",
			pdfGuidanceBase: "WhatsApp लिंक पहले से भरे संदेश के साथ खुलते हैं, लेकिन PDF फ़ाइलें अपने-आप संलग्न नहीं कर सकते।",
			pdfGuidanceWebShare: "समर्थित मोबाइल/डेस्कटॉप ब्राउज़र पर डिवाइस से PDF शेयर करें, या PDF डाउनलोड करके WhatsApp में मैन्युअल रूप से जोड़ें।",
			pdfGuidanceManual: "पहले PDF डाउनलोड करें और फिर WhatsApp चैट में मैन्युअल रूप से संलग्न करें।",
			downloadingPdf: "PDF डाउनलोड हो रहा है...",
			downloadPdf: "PDF डाउनलोड करें",
			preparingPdf: "PDF तैयार हो रहा है...",
			sharePdfViaDevice: "डिवाइस से PDF शेयर करें",
			copied: "कॉपी हो गया",
			copyMessage: "संदेश कॉपी करें",
			openWhatsApp: "WhatsApp खोलें",
			notices: {
				clipboardUnavailable: "इस ब्राउज़र में क्लिपबोर्ड उपलब्ध नहीं है। संदेश को मैन्युअल रूप से चुनकर कॉपी करें।",
				copyFailed: "स्वचालित कॉपी विफल रही। संदेश को मैन्युअल रूप से चुनकर कॉपी करें।",
				downloadedManualAttach: "{{filename}} डाउनलोड हो गया। अब आप इसे WhatsApp के अंदर मैन्युअल रूप से संलग्न कर सकते हैं।",
				pdfDownloadError: "PDF दस्तावेज़ डाउनलोड नहीं हो सका।",
				directShareUnsupported: "आपका ब्राउज़र सीधे PDF फ़ाइल शेयरिंग का समर्थन नहीं करता है। नीचे से PDF डाउनलोड करें और WhatsApp में मैन्युअल रूप से जोड़ें।",
				directShareUnavailable: "इस डिवाइस/ब्राउज़र पर सीधा PDF शेयर उपलब्ध नहीं है। कृपया PDF डाउनलोड करें और WhatsApp में मैन्युअल रूप से जोड़ें।"
			}
		}
	},
	payments: {
		paymentStatus: {
			POSTED: "पोस्ट किया गया",
			REVERSED: "पलटा गया"
		},
		targetTypes: {
			INVOICE: "चालान (बिल)",
			OPENING_BALANCE: "प्रारंभिक बकाया"
		},
		eligibility: {
			selectCustomer: "खाता विवरण देखने और भुगतान दर्ज करने के लिए ग्राहक चुनें।",
			accountLoadError: "ग्राहक खाता सारांश लोड नहीं हो सका। भुगतान दर्ज करने से पहले पुनः प्रयास करें।",
			accountLoading: "ग्राहक वित्तीय खाता सारांश लोड हो रहा है...",
			openingBalancePending: "इस ग्राहक का प्रारंभिक बकाया इनिशियलाइज़ेशन लंबित है। भुगतान दर्ज करने से पहले प्रारंभिक बकाया आयात करें।",
			inactiveWithDues: "निष्क्रिय ग्राहक पर बकाया है — खुला बकाया चुकाने के लिए भुगतान की अनुमति है।",
			inactiveNoDues: "निष्क्रिय ग्राहक पर वर्तमान में कोई खुला बकाया नहीं है।",
			advanceOnly: "कोई अवैतनिक बिल या खुला बकाया नहीं है। दर्ज किया गया कोई भी भुगतान गैर-आवंटित एडवांस क्रेडिट के रूप में रहेगा।"
		},
		selector: {
			selectedCustomerFallback: "चयनित ग्राहक",
			customerLabel: "ग्राहक *",
			clearInvoiceLock: "ग्राहक बदलने के लिए बिल चयन हटाएं",
			tiedToInvoice: "बिल से जुड़ा है",
			changeCustomer: "ग्राहक बदलें",
			keepSelected: "चयनित रखें",
			switchCustomer: "बदलें",
			searchPlaceholder: "नाम, कोड, मोबाइल, इलाका या पता खोजें...",
			searchAria: "भुगतान के लिए ग्राहक खोजें",
			clearSearchAria: "ग्राहक खोज साफ़ करें",
			loading: "ग्राहक लोड हो रहे हैं...",
			loadError: "ग्राहक लोड नहीं हो सके।",
			noMatches: "“{{query}}” के लिए कोई मिलता-जुलता ग्राहक नहीं मिला।",
			clearSearch: "खोज साफ़ करें",
			noCustomersYet: "इस दुकान में अभी तक कोई ग्राहक नहीं है। भुगतान दर्ज करने से पहले ग्राहक जोड़ें।",
			listboxAria: "पात्र ग्राहक",
			openingPending: "प्रारंभिक बकाया इनिशियलाइज़ेशन लंबित",
			pagination: "पृष्ठ {{page}} / {{totalPages}} ({{count}} ग्राहक)",
			prev: "पिछला",
			next: "अगला"
		},
		formModal: {
			title: "ग्राहक भुगतान दर्ज करें",
			titleWithCustomer: "ग्राहक भुगतान दर्ज करें — {{name}}",
			subtitle: "खुले बकाया से अधिक बची हुई कोई भी राशि सुरक्षित रूप से गैर-आवंटित एडवांस क्रेडिट के रूप में रहती है।",
			validation: {
				selectCustomer: "कृपया एक ग्राहक चुनें।",
				accountNotReady: "ग्राहक वित्तीय खाता भुगतान दर्ज करने के लिए तैयार नहीं है।",
				manualExceedsAmount: "कुल मैनुअल आवंटन भुगतान राशि से अधिक नहीं हो सकता।",
				chequeRefRequired: "चेक भुगतान के लिए चेक नंबर / बैंक संदर्भ आवश्यक है।",
				submitError: "भुगतान दर्ज नहीं किया जा सका।"
			},
			loadingSummary: "ग्राहक वित्तीय खाता सारांश लोड हो रहा है...",
			summaryLoadError: "ग्राहक वित्तीय सारांश लोड नहीं हो सका।",
			netLabel: "नेट: {{balance}}",
			outstandingDues: "बकाया राशि",
			unpaidInvoices: "अवैतनिक बिल",
			availableAdvance: "उपलब्ध एडवांस",
			openingBalanceWarning: "प्रारंभिक शेष ({{amount}} {{type}}) अभी तक बहीखाते में इनिशियलाइज़ नहीं हुआ है। भुगतान पोस्ट करने से पहले प्रारंभिक शेष आयात करें।",
			reviewAndImport: "समीक्षा करें और आयात करें",
			fields: {
				amountReceived: "प्राप्त राशि (₹) *",
				amountPlaceholder: "जैसे, 1500",
				paymentDate: "भुगतान तिथि *",
				paymentMethod: "भुगतान का तरीका *",
				chequeClearedOption: "चेक (क्लियर हुआ)",
				chequeReferenceLabel: "क्लियर चेक नंबर / बैंक संदर्भ *",
				referenceLabel: "संदर्भ / UTR / चेक # (वैकल्पिक)",
				chequeReferencePlaceholder: "क्लियर चेक नंबर और बैंक दर्ज करें...",
				referencePlaceholder: "जैसे, UPI संदर्भ 4129...",
				chequeHint: "केवल क्लियर हुआ चेक: बैंक क्लियरेंस के बाद ही चेक भुगतान दर्ज करें।",
				allocationStrategy: "आवंटन रणनीति",
				strategyFifo: "सबसे पुराना बकाया पहले (FIFO)",
				strategyManual: "बिल के अनुसार मैनुअल आवंटन",
				notesLabel: "टिप्पणियां (वैकल्पिक)",
				notesPlaceholder: "वैकल्पिक रसीद नोट"
			},
			previewWarning: "प्रीव्यू चेतावनी।",
			preview: {
				title: "लाइव आवंटन प्रीव्यू",
				current: "वर्तमान: {{balance}}",
				projected: "अनुमानित: {{balance}}",
				manualPrompt: "विशिष्ट अवैतनिक बिलों / बकाया पर लागू करने के लिए ₹ दर्ज करें:",
				unpaidItem: "अवैतनिक: {{amount}}",
				dueDate: "देय {{date}}",
				unappliedRetained: "शेष गैर-आवंटित एडवांस"
			},
			saving: "भुगतान सहेजा जा रहा है...",
			save: "भुगतान सहेजें",
			fillFullDue: "पूरा बकाया भरें ({{amount}})",
			otherMethodAria: "अन्य भुगतान माध्यम",
			otherMethodOption: "अन्य (बैंक / चेक)...",
			advancedOptionsToggle: "तिथि, संदर्भ, मैनुअल आवंटन और टिप्पणियां",
			receiptStep: {
				title: "भुगतान दर्ज — रसीद तैयार",
				subtitle: "रसीद {{number}}",
				customer: "ग्राहक",
				method: "भुगतान का तरीका",
				openFullReceipt: "रसीद खोलें",
				recordAnother: "एक और दर्ज करें"
			}
		},
		page: {
			pageTitle: "ग्राहक भुगतान",
			heading: "भुगतान रसीदें और संग्रह",
			subtitle: "नकद, UPI, बैंक ट्रांसफर और चेक भुगतान, आवंटन और एडवांस क्रेडिट ट्रैक करें।",
			exportCsv: "CSV निर्यात करें",
			recordPayment: "भुगतान दर्ज करें",
			simplified: {
				filtersAndExport: "फ़िल्टर और CSV निर्यात",
				openReceipt: "रसीद खोलें"
			},
			pdfError: "भुगतान रसीद PDF डाउनलोड नहीं हो सकी।",
			loadError: "भुगतान लोड नहीं हो सके।",
			loading: "भुगतान लोड हो रहे हैं",
			filters: {
				searchPlaceholder: "रसीद #, संदर्भ #, ग्राहक खोजें...",
				fromDateAria: "प्रारंभ तिथि",
				toDateAria: "अंतिम तिथि",
				allModes: "सभी माध्यम",
				bankShort: "बैंक",
				allStatus: "सभी स्थिति"
			},
			empty: {
				title: "कोई ग्राहक भुगतान दर्ज नहीं किया गया",
				description: "मासिक बिल चुकाने या एडवांस क्रेडिट जोड़ने के लिए ग्राहकों से नकद, UPI या बैंक भुगतान दर्ज करें।"
			},
			table: {
				receiptNumber: "रसीद #",
				date: "तिथि",
				customer: "ग्राहक",
				modeRef: "माध्यम / संदर्भ",
				amount: "राशि",
				allocated: "आवंटित",
				unapplied: "गैर-आवंटित",
				status: "स्थिति",
				receiptPdf: "रसीद PDF",
				customerFallback: "ग्राहक"
			},
			actions: {
				preview: "प्रीव्यू",
				saving: "सहेज रहा है...",
				pdf: "PDF",
				print: "प्रिंट",
				whatsapp: "WhatsApp",
				downloadAria: "{{number}} के लिए रसीद PDF डाउनलोड करें",
				printAria: "{{number}} के लिए A4 रसीद प्रिंट करें",
				whatsappAria: "{{number}} को WhatsApp पर साझा करें",
				shareHint: "{{number}} साझा करें"
			},
			pagination: {
				summary: "पृष्ठ {{page}} / {{totalPages}} ({{count}} रसीदें)",
				previous: "पिछला",
				next: "अगला"
			}
		},
		detail: {
			pageTitleFallback: "भुगतान रसीद",
			backLink: "ग्राहक भुगतान पर वापस जाएं",
			loading: "भुगतान रसीद लोड हो रही है",
			loadError: "भुगतान रसीद लोड नहीं हो सकी।",
			advancedControlsToggle: "उन्नत लेखांकन नियंत्रण (आवंटन हटाएं / पलटें)",
			feedback: {
				allocated: "{{allocated}} आवंटित किया गया ({{remaining}} गैर-आवंटित शेष)।",
				allocateError: "गैर-आवंटित भुगतान क्रेडिट आवंटित नहीं हो सका।",
				reversed: "भुगतान पलट दिया गया और संबंधित आवंटन फिर से खुल गए।",
				reverseError: "भुगतान पलटा नहीं जा सका।",
				unallocated: "{{count}} आवंटन हटाए गए ({{amount}} गैर-आवंटित क्रेडिट में वापस)।",
				unallocateError: "भुगतान का आवंटन नहीं हटाया जा सका।",
				pdfError: "रसीद PDF डाउनलोड नहीं हो सकी।"
			},
			actions: {
				previewReceipt: "रसीद प्रीव्यू करें",
				downloading: "डाउनलोड हो रहा है...",
				downloadPdf: "PDF डाउनलोड करें",
				shareWhatsapp: "WhatsApp से साझा करें",
				printA4: "A4 प्रिंट करें",
				allocateCredit: "गैर-आवंटित क्रेडिट आवंटित करें",
				unallocate: "आवंटन हटाएं",
				reversePayment: "भुगतान पलटें",
				shareHint: "{{number}} साझा करें"
			},
			linkedRefundNote: "नोट: इस भुगतान में {{amount}} के लिंक्ड रिफंड हैं और इसे पलटा नहीं जा सकता।",
			customerPrefix: "ग्राहक:",
			customerFallback: "ग्राहक",
			datePrefix: "तिथि: {{date}}",
			kpi: {
				receiptAmount: "रसीद राशि",
				allocated: "आवंटित",
				refunded: "रिफंड किया गया",
				unappliedAdvance: "गैर-आवंटित एडवांस"
			},
			meta: {
				paymentMethod: "भुगतान का तरीका",
				referenceNumber: "संदर्भ संख्या",
				notes: "टिप्पणियां"
			},
			reversedBanner: "पलटा गया: {{reason}} ({{date}})",
			reversedFallback: "पलटा गया",
			allocations: {
				heading: "आवंटन ({{count}})",
				empty: "इस भुगतान से अभी तक कोई आवंटन लागू नहीं किया गया है।",
				date: "तिथि",
				appliedTo: "लागू किया गया",
				amount: "राशि",
				status: "स्थिति"
			},
			refunds: {
				heading: "लिंक्ड रिफंड ({{count}})",
				viewReceipt: "रिफंड रसीद देखें",
				saving: "सहेज रहा है...",
				pdf: "PDF",
				whatsapp: "WhatsApp",
				whatsappAria: "{{number}} को WhatsApp पर साझा करें"
			},
			auditTrail: "ऑडिट ट्रेल",
			allocateModal: {
				title: "गैर-आवंटित क्रेडिट आवंटित करें ({{amount}})",
				strategyLabel: "आवंटन रणनीति",
				strategyAuto: "सबसे पुराना बकाया पहले (ऑटो)",
				strategyManual: "बिल के अनुसार मैनुअल आवंटन",
				openAmount: "खुला बकाया: {{amount}}",
				submitting: "आवंटित हो रहा है...",
				submit: "आवंटन लागू करें"
			},
			reverseModal: {
				title: "भुगतान पलटें ({{number}})",
				description: "भुगतान पलटने से इस रसीद के सभी सक्रिय आवंटन रद्द हो जाते हैं और एक रिवर्सिंग लेजर डेबिट पोस्ट होता है।",
				reasonLabel: "पलटने का कारण *",
				reasonPlaceholder: "जैसे, चेक बाउंस हुआ या डुप्लिकेट UPI एंट्री",
				confirmLabel: "मैं इस भुगतान रसीद को पलटने की पुष्टि करता/करती हूं।",
				submitting: "पलटा जा रहा है...",
				submit: "पलटने की पुष्टि करें"
			},
			unallocateModal: {
				title: "भुगतान आवंटन हटाएं ({{number}})",
				description: "आवंटन हटाने से यह भुगतान रसीद पोस्टेड रहती है जबकि चयनित बिल या प्रारंभिक बकाया आवंटन वापस गैर-आवंटित ग्राहक क्रेडिट में आ जाते हैं (ताकि बिल रद्द या पुनः आवंटित किए जा सकें)।",
				selectPrompt: "आवंटन चुनें (सभी को हटाने के लिए सभी को अनचेक छोड़ दें):",
				reasonLabel: "आवंटन हटाने का कारण *",
				reasonPlaceholder: "जैसे, मासिक बिल रद्द करके फिर से जारी करना है",
				confirmLabel: "मैं इस भुगतान से {{scope}} आवंटन हटाने की पुष्टि करता/करती हूं।",
				scopeSelected: "{{count}} चयनित",
				scopeAll: "सभी सक्रिय",
				submitting: "हटाया जा रहा है...",
				submit: "आवंटन हटाने की पुष्टि करें"
			}
		}
	},
	accounts: {
		adjustmentKind: {
			DISCOUNT: "छूट / माफ़ी",
			ADDITIONAL_CHARGE: "अतिरिक्त शुल्क",
			BILLING_CORRECTION: "बिलिंग सुधार",
			OUTSTANDING_CORRECTION: "बकाया सुधार",
			PROMOTIONAL_CREDIT: "प्रमोशनल क्रेडिट",
			OTHER: "अन्य"
		},
		ledgerDirection: {
			CREDIT: "क्रेडिट",
			DEBIT: "डेबिट"
		},
		recordStatus: {
			POSTED: "पोस्ट किया गया",
			REVERSED: "पलटा गया"
		},
		refundModal: {
			title: "एडवांस रिफंड जारी करें — {{name}}",
			refundableAdvance: "रिफंड योग्य गैर-आवंटित एडवांस: {{amount}}",
			nonRefundableNote: "प्रमोशनल / छूट क्रेडिट ({{amount}}) केवल बिल समायोजन के लिए हैं और नकद रिफंड योग्य नहीं हैं।",
			validation: {
				exceedsRefundable: "रिफंड राशि रिफंड योग्य एडवांस ({{amount}}) से अधिक नहीं हो सकती।",
				chequeRefRequired: "चेक रिफंड के लिए चेक नंबर / बैंक संदर्भ आवश्यक है।",
				reasonMinLength: "कृपया रिफंड का कारण लिखें (कम से कम 3 अक्षर)।",
				submitError: "रिफंड जारी नहीं किया जा सका।"
			},
			fields: {
				creditSource: "क्रेडिट स्रोत (वैकल्पिक)",
				autoSelectSource: "मेल खाने वाला गैर-आवंटित क्रेडिट स्वतः चुनें",
				sourceOption: "{{label}} ({{date}}) — उपलब्ध {{amount}}",
				refundAmount: "रिफंड राशि (₹) *",
				amountPlaceholder: "जैसे, 200",
				refundDate: "रिफंड तिथि",
				method: "माध्यम",
				chequeReferenceLabel: "चेक नंबर / बैंक संदर्भ *",
				referenceLabel: "संदर्भ # (वैकल्पिक)",
				chequeReferencePlaceholder: "चेक नंबर और बैंक दर्ज करें...",
				referencePlaceholder: "UPI / चेक / नकद वाउचर संदर्भ",
				reasonLabel: "कारण *",
				reasonPlaceholder: "जैसे, ग्राहक बाहर चले गए, अप्रयुक्त एडवांस वापस किया"
			},
			submitting: "रिफंड जारी हो रहा है...",
			submit: "रिफंड जारी करें"
		},
		adjustmentModal: {
			title: "लेजर समायोजन पोस्ट करें — {{name}}",
			subtitle: "समायोजन सीधे अपरिवर्तनीय ग्राहक बहीखाते में पोस्ट होते हैं।",
			validation: {
				reasonMinLength: "कृपया स्पष्ट कारण लिखें (कम से कम 3 अक्षर)।",
				submitError: "समायोजन सहेजा नहीं जा सका।"
			},
			fields: {
				adjustmentKind: "समायोजन प्रकार",
				ledgerDirection: "लेजर दिशा",
				creditOption: "क्रेडिट (ग्राहक बकाया कम करता है)",
				debitOption: "डेबिट (ग्राहक बकाया बढ़ाता है)",
				amount: "राशि (₹) *",
				amountPlaceholder: "जैसे, 100",
				effectiveDate: "प्रभावी तिथि",
				autoAllocate: "सबसे पुराने खुले बकाया पर स्वतः क्रेडिट लागू करें",
				isRefundableCredit: "नकद रिफंड के लिए पात्र (अनचेक रखने पर प्रमोशनल/छूट क्रेडिट गैर-रिफंड योग्य रहते हैं)",
				reasonLabel: "कारण *",
				reasonPlaceholder: "बताएं कि यह समायोजन क्यों पोस्ट किया जा रहा है"
			},
			submitting: "पोस्ट हो रहा है...",
			submit: "समायोजन पोस्ट करें"
		},
		statementModal: {
			ariaLabel: "{{name}} के लिए खाता विवरण",
			title: "ग्राहक खाता विवरण",
			istPeriod: "IST अवधि:",
			closeAria: "खाता विवरण मोडल बंद करें",
			pdfError: "खाता विवरण PDF डाउनलोड नहीं हो सकी।",
			validation: {
				datesRequired: "कृपया प्रारंभ तिथि और अंतिम तिथि दोनों चुनें।",
				invalidFormat: "कृपया YYYY-MM-DD प्रारूप में मान्य कैलेंडर तिथियां दर्ज करें।",
				startAfterEnd: "प्रारंभ तिथि अंतिम तिथि के बराबर या उससे पहले होनी चाहिए।",
				maxRangeExceeded: "खाता विवरण प्रति अनुरोध अधिकतम 12 महीनों तक सीमित हैं (इस प्रारंभ तिथि के लिए {{date}} तक)।"
			},
			presets: {
				current_month: "वर्तमान माह",
				previous_month: "पिछला माह",
				last_3_months: "पिछले 3 माह",
				last_6_months: "पिछले 6 माह",
				current_fy: "वर्तमान वित्त वर्ष (अप्रैल–मार्च)",
				custom: "कस्टम अवधि"
			},
			fromDateLabel: "प्रारंभ तिथि (IST)",
			toDateLabel: "अंतिम तिथि (IST)",
			maxRangeHint: "प्रति विवरण अधिकतम 12 कैलेंडर माह।",
			loading: "ग्राहक खाता विवरण तैयार हो रहा है",
			loadErrorTitle: "खाता विवरण तैयार नहीं हो सका",
			loadErrorFallback: "ग्राहक बहीखाते की जांच करते समय एक अनपेक्षित त्रुटि हुई।",
			unmigratedOpening: {
				title: "गैर-आयातित प्रारंभिक शेष मौजूद है",
				asOfSuffix: " ({{date}} तक)",
				body: "{{amount}} ({{type}}{{asOf}}) का प्रारंभिक शेष अभी तक बहीखाते में आयात नहीं किया गया है और विवरण के कुल योग से बाहर रखा गया है।"
			},
			laterActivity: {
				title: "{{date}} के बाद की खाता गतिविधि दर्ज की गई",
				bodyPrefix: "दिनांक",
				bodyWas: "को अंतिम शेष था",
				bodyWhereas: ", जबकि आज का लाइव खाता शेष है"
			},
			summary: {
				openingBalance: "प्रारंभिक शेष",
				beforeDate: "{{date}} से पहले",
				billedNet: "बिल राशि (शुद्ध)",
				gross: "सकल: {{amount}}",
				paymentsNet: "भुगतान (शुद्ध)",
				reversals: "पलटाव: {{amount}}",
				adjustmentsNet: "समायोजन (शुद्ध)",
				debitCreditHint: "+डेबिट / −क्रेडिट",
				refundsIssued: "जारी रिफंड",
				periodTotal: "अवधि का कुल योग",
				closingBalance: "अंतिम शेष",
				asOfDate: "{{date}} तक"
			},
			ledger: {
				heading: "कालानुक्रमिक विवरण बहीखाता",
				transactionsCount: "{{count}} लेनदेन",
				columns: {
					date: "तिथि",
					reference: "संदर्भ",
					description: "विवरण",
					debit: "डेबिट (Dr)",
					credit: "क्रेडिट (Cr)",
					runningBalance: "चालू शेष"
				},
				openingTag: "प्रारंभिक",
				openingDescription: "आगे लाया गया प्रारंभिक शेष ({{date}} से पहले)",
				emptyRange: "{{fromDate}} और {{toDate}} के बीच कोई लेनदेन पोस्ट नहीं हुआ।",
				emptyMobile: "इस अवधि में कोई लेनदेन पोस्ट नहीं हुआ।",
				closingTag: "अंतिम",
				closingDescription: "अवधि योग और अंतिम शेष ({{date}} तक)",
				mobileDebit: "+{{amount}} Dr",
				mobileCredit: "-{{amount}} Cr",
				mobileBalance: "शेष: {{balance}}",
				mobileTotals: "Dr {{debits}} · Cr {{credits}}"
			},
			footer: {
				readOnlyNote: "केवल पढ़ने योग्य सत्यापित बहीखाता विवरण · किसी खाता शेष में बदलाव नहीं।",
				previewPdf: "A4 PDF प्रीव्यू",
				printA4: "A4 प्रिंट करें",
				downloading: "डाउनलोड हो रहा है...",
				downloadPdf: "PDF डाउनलोड करें",
				shareWhatsapp: "WhatsApp से साझा करें",
				shareHint: "खाता विवरण · {{name}}"
			},
			pdfPreview: {
				title: "खाता विवरण · {{name}}",
				subtitle: "{{code}} · {{fromDate}} से {{toDate}}",
				ariaLabel: "{{name}} के लिए खाता विवरण PDF प्रीव्यू",
				loadingText: "A4 खाता विवरण PDF तैयार हो रही है...",
				errorTitle: "खाता विवरण PDF लोड नहीं हो सकी",
				fallbackError: "खाता विवरण PDF लोड नहीं हो सकी।"
			}
		},
		tab: {
			loading: "ग्राहक खाता लोड हो रहा है",
			loadError: "ग्राहक खाता सारांश लोड नहीं हो सका।",
			receiptPdfError: "रसीद PDF डाउनलोड नहीं हो सकी।",
			reverseAdjustmentError: "वित्तीय समायोजन पलटा नहीं जा सका।",
			unmigratedWarning: "प्रारंभिक शेष ({{amount}} {{type}}) अभी तक वित्तीय बहीखाते में आयात नहीं हुआ है।",
			reviewAndImport: "समीक्षा करें और आयात करें",
			kpi: {
				netBalance: "शुद्ध खाता शेष",
				openDues: "खुला अवैतनिक बकाया",
				openItemsCount: "{{count}} खुले मद",
				unappliedAdvance: "गैर-आवंटित एडवांस",
				advanceBreakdown: "{{refundable}} रिफंड योग्य · {{nonRefundable}} प्रमोशनल/गैर-रिफंड योग्य",
				currentMonthUnbilled: "वर्तमान माह गैर-बिलित",
				deliveredItemsCount: "{{count}} डिलीवर किए गए मद"
			},
			actions: {
				billingMonthAria: "बिलिंग माह",
				previewBillMonth: "प्रीव्यू / माह का बिल बनाएं",
				recordPayment: "भुगतान दर्ज करें",
				addAdjustment: "समायोजन जोड़ें",
				issueRefund: "रिफंड जारी करें",
				accountStatement: "खाता विवरण",
				sendReminderWhatsapp: "भुगतान अनुस्मारक भेजें (WhatsApp)",
				reminderHint: "भुगतान अनुस्मारक · {{name}}",
				shareAdvanceWhatsapp: "एडवांस शेष साझा करें (WhatsApp)",
				advanceHint: "एडवांस अपडेट · {{name}}"
			},
			subViews: {
				ledger: "खाता बही (लेजर)",
				invoices: "चालान (बिल)",
				payments: "भुगतान",
				adjustments: "समायोजन और रिफंड"
			},
			ledger: {
				heading: "कालानुक्रमिक ग्राहक बहीखाता",
				fromDateAria: "बहीखाता प्रारंभ तिथि",
				toDateAria: "बहीखाता अंतिम तिथि",
				statementPdfShare: "विवरण PDF / साझा करें",
				exportCsv: "CSV निर्यात करें",
				loading: "बहीखाता प्रविष्टियां लोड हो रही हैं",
				columns: {
					date: "तिथि",
					entryNumber: "प्रविष्टि #",
					description: "विवरण",
					debit: "डेबिट (शुल्क)",
					credit: "क्रेडिट (भुगतान)",
					runningBalance: "चालू शेष",
					receipt: "रसीद"
				},
				carryForwardTag: "आगे ले जाया गया",
				openingBeforeRange: "अवधि से पहले का प्रारंभिक शेष",
				empty: "इस तिथि सीमा में कोई बहीखाता प्रविष्टि नहीं है।",
				pdfButton: "PDF",
				periodTotals: "अवधि योग और अंतिम शेष",
				pagination: "पृष्ठ {{page}} / {{totalPages}}",
				previous: "पिछला",
				next: "अगला"
			},
			invoices: {
				heading: "ग्राहक चालान (बिल)",
				loading: "ग्राहक के बिल लोड हो रहे हैं",
				empty: "इस ग्राहक के लिए अभी तक कोई मासिक बिल नहीं बना है।",
				columns: {
					billNumber: "बिल #",
					month: "माह",
					dueDate: "देय तिथि",
					total: "कुल",
					remaining: "शेष",
					status: "स्थिति",
					action: "कार्रवाई"
				},
				monthlyBillFallback: "मासिक बिल",
				shareHint: "{{label}} साझा करें",
				whatsapp: "WhatsApp",
				payBill: "बिल चुकाएं"
			},
			payments: {
				heading: "ग्राहक भुगतान",
				loading: "ग्राहक भुगतान लोड हो रहे हैं",
				empty: "इस ग्राहक के लिए अभी तक कोई भुगतान दर्ज नहीं हुआ है।",
				columns: {
					receiptNumber: "रसीद #",
					date: "तिथि",
					mode: "माध्यम",
					amount: "राशि",
					unapplied: "गैर-आवंटित",
					status: "स्थिति",
					receiptPdf: "रसीद PDF"
				},
				preview: "प्रीव्यू",
				saving: "सहेज रहा है...",
				pdf: "PDF",
				print: "प्रिंट",
				whatsapp: "WhatsApp",
				shareHint: "{{number}} साझा करें"
			},
			adjustmentsSection: {
				heading: "वित्तीय समायोजन",
				loading: "समायोजन लोड हो रहे हैं",
				empty: "कोई मैनुअल क्रेडिट या डेबिट शुल्क दर्ज नहीं किया गया।",
				reverse: "पलटें"
			},
			refundsSection: {
				heading: "ग्राहक रिफंड",
				loading: "रिफंड लोड हो रहे हैं",
				empty: "इस ग्राहक को कोई एडवांस रिफंड जारी नहीं किया गया।",
				viewReceipt: "रिफंड रसीद देखें",
				saving: "सहेज रहा है...",
				downloadPdf: "PDF डाउनलोड करें",
				printA4: "A4 प्रिंट करें",
				whatsapp: "WhatsApp",
				shareHint: "{{number}} साझा करें"
			},
			reverseAdjustmentModal: {
				title: "समायोजन पलटें ({{number}})",
				reasonLabel: "पलटने का कारण *",
				reasonPlaceholder: "जैसे, गलत ग्राहक के तहत दर्ज हो गया",
				confirmLabel: "मैं इस समायोजन को पलटने की पुष्टि करता/करती हूं।",
				submitting: "पलटा जा रहा है...",
				submit: "पलटने की पुष्टि करें"
			}
		}
	},
	expensesReports: {
		expenses: {
			status: {
				POSTED: "पोस्ट किया गया",
				REVERSED: "पलटा गया"
			},
			formModal: {
				title: "दुकान खर्च दर्ज करें",
				validation: {
					selectCategory: "कृपया एक सक्रिय खर्च श्रेणी चुनें।",
					chequeRefRequired: "चेक खर्च के लिए चेक नंबर / बैंक संदर्भ आवश्यक है।",
					submitError: "खर्च सहेजा नहीं जा सका।"
				},
				fields: {
					category: "श्रेणी *",
					amount: "राशि (₹) *",
					amountPlaceholder: "जैसे, 450",
					date: "तिथि *",
					paidVia: "भुगतान माध्यम *",
					vendorLabel: "विक्रेता / प्राप्तकर्ता (वैकल्पिक)",
					vendorPlaceholder: "जैसे, HP पेट्रोल पंप",
					chequeReferenceLabel: "चेक नंबर / बैंक संदर्भ *",
					referenceLabel: "संदर्भ # (वैकल्पिक)",
					chequeReferencePlaceholder: "चेक नंबर और बैंक दर्ज करें...",
					referencePlaceholder: "बिल / UPI संदर्भ",
					descriptionLabel: "विवरण / नोट्स (वैकल्पिक)",
					descriptionPlaceholder: "जैसे, रूट 2 डिलीवरी स्कूटर ईंधन"
				},
				saving: "सहेजा जा रहा है...",
				save: "खर्च सहेजें"
			},
			page: {
				pageTitle: "दुकान के खर्च",
				heading: "दुकान खर्च रजिस्टर",
				subtitle: "नकद/UPI ट्रैकिंग के साथ दूध खरीद, ईंधन, पैकेजिंग, किराया और विविध खर्च दर्ज करें।",
				errors: {
					initDefaults: "डिफ़ॉल्ट खर्च श्रेणियां लोड नहीं हो सकीं।",
					createCategory: "खर्च श्रेणी नहीं बनाई जा सकी।",
					updateCategory: "खर्च श्रेणी अपडेट नहीं हो सकी।",
					reverseExpense: "खर्च पलटा नहीं जा सका।"
				},
				actions: {
					initializing: "प्रारंभ हो रहा है...",
					loadDefaults: "डिफ़ॉल्ट श्रेणियां लोड करें",
					categories: "श्रेणियां",
					exportCsv: "CSV निर्यात करें",
					addExpense: "खर्च जोड़ें"
				},
				kpi: {
					totalPosted: "कुल पोस्ट खर्च (फ़िल्टर किए गए)",
					matchingEntries: "मेल खाने वाली प्रविष्टियां",
					activeCategories: "सक्रिय श्रेणियां"
				},
				filters: {
					searchPlaceholder: "खर्च #, विक्रेता, नोट खोजें...",
					fromDateAria: "प्रारंभ तिथि",
					toDateAria: "अंतिम तिथि",
					allCategories: "सभी श्रेणियां",
					mode: "माध्यम",
					bankShort: "बैंक",
					status: "स्थिति"
				},
				loading: "खर्च लोड हो रहे हैं",
				empty: {
					title: "कोई खर्च नहीं मिला",
					description: "दुकान की खरीद, डिलीवरी ईंधन, पैकेजिंग या उपयोगिता लागत यहां दर्ज करें।"
				},
				table: {
					expenseNumber: "खर्च #",
					date: "तिथि",
					category: "श्रेणी",
					vendorDetails: "विक्रेता / विवरण",
					mode: "माध्यम",
					amount: "राशि",
					status: "स्थिति",
					action: "कार्रवाई",
					reverse: "पलटें"
				},
				pagination: {
					summary: "पृष्ठ {{page}} / {{totalPages}}",
					previous: "पिछला",
					next: "अगला"
				},
				categoriesModal: {
					title: "खर्च श्रेणियां प्रबंधित करें",
					newPlaceholder: "नई कस्टम श्रेणी का नाम...",
					add: "जोड़ें",
					missingPrompt: "मानक डेयरी श्रेणियां गायब हैं?",
					loading: "लोड हो रहा है...",
					loadDefaults: "डिफ़ॉल्ट श्रेणियां लोड करें",
					rename: "नाम बदलें",
					deactivate: "निष्क्रिय करें",
					activate: "सक्रिय करें"
				},
				reverseModal: {
					title: "खर्च पलटें ({{number}})",
					reasonLabel: "पलटने का कारण *",
					reasonPlaceholder: "जैसे, डुप्लिकेट ईंधन बिल प्रविष्टि",
					confirmLabel: "मैं इस खर्च प्रविष्टि को पलटने की पुष्टि करता/करती हूं।",
					submitting: "पलटा जा रहा है...",
					submit: "पलटने की पुष्टि करें"
				}
			}
		},
		reports: {
			pageTitle: "वित्तीय रिपोर्ट और मिलान",
			exportCsv: "CSV निर्यात करें",
			customerFallback: "ग्राहक",
			fulfilmentFilterAria: "पूर्ति माध्यम के अनुसार फ़िल्टर करें",
			fulfilmentModes: {
				ALL: "सभी पूर्ति माध्यम",
				HOME_DELIVERY: "होम डिलीवरी",
				STORE_PICKUP: "स्टोर पिकअप",
				MIXED: "मिश्रित (होम + पिकअप)"
			},
			tabs: {
				billing: "बिलिंग सारांश",
				"fulfilment-operations": "पूर्ति और संचालन",
				"outstanding-dues": "बकाया राशि",
				collections: "संग्रह (वसूली)",
				advances: "एडवांस राशि",
				expenses: "खर्च",
				"cash-movement": "नकद प्रवाह",
				unbilled: "गैर-बिलित डिलीवरी",
				"opening-balances": "प्रारंभिक शेष",
				reconciliation: "मिलान जांच"
			},
			simplified: {
				moreReportsShow: "अन्य लेखा रिपोर्ट्स ({{count}})",
				moreReportsHide: "लेखा रिपोर्ट्स छिपाएं"
			},
			billing: {
				heading: "मासिक बिलिंग सारांश",
				loading: "रिपोर्ट लोड हो रही है",
				loadError: "मासिक बिलिंग सारांश लोड नहीं हो सका।",
				postedBills: "पोस्ट किए गए बिल",
				voidedBills: "रद्द (वॉइड) बिल",
				totalBilled: "कुल बिल राशि",
				collectedApplied: "संग्रहीत / लागू",
				remainingDue: "शेष बकाया",
				homeDeliverySubtotal: "होम डिलीवरी शुल्क",
				storePickupSubtotal: "स्टोर पिकअप शुल्क",
				mixedInvoices: "मिश्रित बिल",
				invoicesCountSub: "{{count}} होम-केवल बिल",
				pickupMixedCountSub: "{{pickup}} पिकअप-केवल · {{mixed}} मिश्रित",
				emptyTitle: "{{month}} के लिए कोई मासिक बिल नहीं",
				emptyDescription: "इस बिलिंग माह के लिए बने बिल यहां दिखाई देंगे।",
				table: {
					billNumber: "बिल #",
					customer: "ग्राहक",
					fulfilment: "पूर्ति माध्यम",
					total: "कुल",
					remaining: "शेष",
					status: "स्थिति"
				}
			},
			operations: {
				heading: "पूर्ति और दैनिक संचालन रिपोर्ट",
				subtitle: "होम डिलीवरी और स्टोर पिकअप मात्रा, ग्राहक सदस्यताएं, स्टाफ गतिविधि और लंबित/छूटे आइटम।",
				loading: "पूर्ति संचालन रिपोर्ट लोड हो रही है",
				loadError: "पूर्ति संचालन रिपोर्ट लोड नहीं हो सकी।",
				shiftFilterAria: "शिफ्ट द्वारा फ़िल्टर करें",
				searchPlaceholder: "ग्राहक या उत्पाद खोजें...",
				noRecords: "चुने गए फ़िल्टर के लिए कोई संचालन रिकॉर्ड नहीं मिला।",
				shifts: {
					ALL: "सभी शिफ्ट",
					MORNING: "सुबह",
					EVENING: "शाम"
				},
				homeSummaryCard: "होम डिलीवरी (पूर्ण / निर्धारित)",
				homeSummarySub: "{{pending}} लंबित · {{notDeliv}} डिलीवर नहीं",
				pickupSummaryCard: "स्टोर पिकअप (लिया+आंशिक / निर्धारित)",
				pickupSummarySub: "{{partial}} आंशिक · {{pending}} लंबित · {{notColl}} छूटा",
				supplyValueCard: "दूध आपूर्ति मूल्य (नकद नहीं)",
				supplyValueSub: "होम {{home}} · पिकअप {{pickup}}",
				subsModeCard: "सक्रिय और रोकी गईं सदस्यताएं",
				subsModeSub: "{{home}} होम · {{pickup}} पिकअप · {{hybrid}} हाइब्रिड",
				productConsumptionTitle: "उत्पाद खपत और मात्रा (अतिरिक्त शामिल, दोहरी गिनती नहीं)",
				dailySeriesTitle: "दैनिक पूर्ति विवरण",
				employeeActivityTitle: "कर्मचारी डिलीवरी और पिकअप गतिविधि (गैर-वित्तीय)",
				pendingUncollectedTitle: "लंबित, रद्द और नहीं लिए गए आइटम",
				subscriptionModesTitle: "पूर्ति माध्यम के अनुसार ग्राहक सदस्यताएं",
				cols: {
					product: "उत्पाद",
					scheduled: "निर्धारित",
					homeDelivered: "होम डिलीवर",
					pickupCollected: "पिकअप लिया",
					combinedActual: "कुल वास्तविक",
					extraIncluded: "शामिल अतिरिक्त",
					uncollectedCancelled: "छूटा / रद्द",
					supplyValue: "आपूर्ति मूल्य",
					date: "तिथि",
					homeCounts: "होम (पूर्ण/निर्धारित)",
					pickupCounts: "पिकअप (लिया/निर्धारित (आंशिक))",
					pendingExcCanc: "लंबित / छूटा / रद्द",
					staff: "कर्मचारी",
					responsibility: "जिम्मेदारी",
					homeActivity: "होम गतिविधि",
					pickupActivity: "पिकअप गतिविधि",
					totalActions: "कुल कार्रवाइयां",
					pendingQty: "लंबित / शेष मात्रा",
					qtyShift: "मात्रा और शिफ्ट"
				}
			},
			dues: {
				heading: "बकाया राशि और आयु विश्लेषण",
				subtitle: "देय तिथि के आयु वर्गों के अनुसार खुली ग्राहक प्राप्य राशियां।",
				loading: "बकाया रिपोर्ट लोड हो रही है",
				loadError: "बकाया राशि रिपोर्ट लोड नहीं हो सकी।",
				aging: {
					openingDues: "प्रारंभिक बकाया",
					notYetDue: "अभी देय नहीं",
					overdue1to30: "1–30 दिन",
					overdue31to60: "31–60 दिन",
					overdue61to90: "61–90 दिन",
					overdueOver90: ">90 दिन"
				},
				table: {
					customer: "ग्राहक",
					openingDue: "प्रारंभिक बकाया",
					notYetDue: "अभी देय नहीं",
					overdue: "अतिदेय",
					netDue: "शुद्ध बकाया",
					action: "कार्रवाई"
				},
				daysShort: "({{days}} दिन)",
				statement: "विवरण",
				remind: "अनुस्मारक",
				reminderHint: "भुगतान अनुस्मारक · {{name}}"
			},
			collections: {
				heading: "वसूली का विवरण",
				loading: "वसूली रिपोर्ट लोड हो रही है",
				loadError: "वसूली रिपोर्ट लोड नहीं हो सकी।",
				totalCollected: "कुल वसूली",
				previousDues: "पिछला माह / प्रारंभिक बकाया",
				currentDues: "वर्तमान अवधि का बकाया",
				advanceUnapplied: "एडवांस / गैर-आवंटित",
				receiptsCount: "{{count}} रसीदें"
			},
			advances: {
				heading: "ग्राहक एडवांस शेष",
				subtitle: "आगामी बिलों या रिफंड के लिए उपलब्ध गैर-आवंटित एडवांस क्रेडिट वाले ग्राहक।",
				loading: "एडवांस रिपोर्ट लोड हो रही है",
				loadError: "ग्राहक एडवांस रिपोर्ट लोड नहीं हो सकी।",
				totalLiability: "कुल एडवांस देयता:",
				customersCount: "({{count}} ग्राहक)",
				table: {
					customer: "ग्राहक",
					unappliedAdvance: "गैर-आवंटित एडवांस",
					sources: "स्रोत",
					action: "कार्रवाई"
				},
				promoTag: " [प्रमोशनल / गैर-रिफंड योग्य]",
				statement: "विवरण",
				notify: "सूचित करें",
				advanceHint: "एडवांस अपडेट · {{name}}"
			},
			expensesSummary: {
				heading: "खर्च सारांश",
				loading: "खर्च रिपोर्ट लोड हो रही है",
				loadError: "खर्च रिपोर्ट लोड नहीं हो सकी।",
				totalPosted: "कुल पोस्ट किए गए खर्च:",
				entriesCount: "({{count}} प्रविष्टियां)",
				byCategory: "श्रेणी के अनुसार",
				byMethod: "भुगतान माध्यम के अनुसार"
			},
			cashMovement: {
				heading: "नकद और UPI आवक / जावक प्रवाह",
				loading: "नकद प्रवाह लोड हो रहा है",
				loadError: "नकद प्रवाह रिपोर्ट लोड नहीं हो सकी।",
				totalInflow: "कुल आवक",
				expensesOutflow: "खर्च जावक",
				refundsOutflow: "रिफंड जावक",
				netMovement: "शुद्ध दर्ज नकद प्रवाह (लाभ नहीं)",
				table: {
					paymentMode: "भुगतान माध्यम",
					inflow: "आवक",
					outflow: "जावक",
					net: "शुद्ध"
				}
			},
			unbilled: {
				heading: "गैर-बिलित डिलीवर किए गए मद",
				loading: "गैर-बिलित डिलीवरी लोड हो रही हैं",
				loadError: "गैर-बिलित डिलीवरी रिपोर्ट लोड नहीं हो सकी।",
				billableUnbilled: "बिल योग्य गैर-बिलित",
				itemsCount: "{{count}} मद",
				preCutoverExcluded: "कटऑफ़-पूर्व बहिष्कृत",
				totalUnlocked: "कुल अनलॉक्ड",
				fulfilmentSplit: "होम {{home}} · पिकअप {{pickup}}",
				table: {
					dateShift: "तिथि / शिफ्ट",
					customer: "ग्राहक",
					product: "उत्पाद",
					cutover: "कटऑफ़",
					amount: "राशि"
				},
				preCutoverBadge: "कटऑफ़-पूर्व",
				billableBadge: "बिल योग्य"
			},
			openingBalances: {
				heading: "प्रारंभिक शेष समीक्षा और सुरक्षित बहीखाता आयात",
				subtitle: "कटऑफ़-पूर्व डिलीवरी ओवरलैप की जांच करते हुए प्रारंभिक ग्राहक बकाया/एडवांस को बहीखाते में सुरक्षित रूप से इनिशियलाइज़ करता है।",
				importSuccess: "{{initialized}} प्रारंभिक शेष बहीखाते में आयात किए गए ({{skipped}} छोड़े गए)।",
				importError: "प्रारंभिक शेष इनिशियलाइज़ नहीं किए जा सके।",
				loading: "प्रारंभिक शेष की समीक्षा हो रही है",
				loadError: "प्रारंभिक शेष समीक्षा लोड नहीं हो सकी।",
				pendingDues: "लंबित बकाया",
				pendingAdvances: "लंबित एडवांस",
				customersCount: "{{count}} ग्राहक",
				alreadyImported: "पहले से आयातित",
				preCutoverOverlaps: "कटऑफ़-पूर्व ओवरलैप",
				confirmCheckbox: "मैंने प्रारंभिक शेष सूची और कटऑफ़-पूर्व सीमाओं ({{convention}}) की समीक्षा कर ली है और लंबित शेष को बहीखाते में आयात करने की पुष्टि करता/करती हूं।",
				importing: "आयात हो रहा है...",
				initializeButton: "प्रारंभिक शेष आयात करें",
				table: {
					customer: "ग्राहक",
					type: "प्रकार",
					amount: "राशि",
					asOfDate: "तारीख तक",
					status: "स्थिति"
				},
				types: {
					DUE: "बकाया",
					ADVANCE: "एडवांस",
					NONE: "कोई नहीं"
				},
				statusImported: "आयातित ({{entry}})",
				statusDoneFallback: "पूर्ण",
				statusPendingOverlap: "लंबित · {{count}} कटऑफ़-पूर्व",
				statusPendingImport: "आयात लंबित"
			},
			reconciliation: {
				heading: "वित्तीय स्थिरता और मिलान जांच",
				subtitle: "ग्राहक बहीखातों, बिलों, आवंटनों, रिफंड और लॉक की गई डिलीवरी की तुलना करने वाला केवल-पठन ऑडिट।",
				rerunButton: "जांच फिर चलाएं",
				loading: "वित्तीय स्थिरता जांच चल रही है",
				loadError: "वित्तीय मिलान जांच चलाई नहीं जा सकी।",
				healthy: "सभी वित्तीय जांच सफलतापूर्वक उत्तीर्ण हुईं।",
				unhealthy: "{{errors}} त्रुटि(यां) और {{warnings}} चेतावनी(यां) मिलीं।",
				checkedSummary: "{{customers}} ग्राहक · {{invoices}} बिल · {{payments}} भुगतान · {{deliveries}} लॉक डिलीवरी की जांच की गई"
			}
		}
	}
};
export { financeHi as default };
