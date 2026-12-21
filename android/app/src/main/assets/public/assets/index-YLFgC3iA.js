const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/AdminDashboardPage-DsotXZIB.js","assets/rolldown-runtime-CO0Nlsmt.js","assets/vendor-query-DAcqLUiE.js","assets/vendor-icons-XJ-RXiJJ.js","assets/vendor-react-DoOFcoxV.js","assets/EmptyState-C7rOVPcS.js","assets/LoadingState-spufYeJJ.js","assets/StatusText-DoQSVKNw.js","assets/AppShell-CnLVdycS.js","assets/PWAInstallPrompt-Cfwz0iWH.js","assets/ChangePasswordModal-RK1uSak8.js","assets/adminApi-CEY5ZBXE.js","assets/formatters-M3pVdF43.js","assets/PlansPage-CAzbPlT5.js","assets/moduleEntitlements-DSASNzZU.js","assets/PlatformSettingsPage-BO-Ujnk_.js","assets/LanguageSelector-C67FLTY6.js","assets/ShopDetailPage-CZ5D3muQ.js","assets/ShopsListPage-DRUNGfvN.js","assets/SubscriptionsPage-Bp8KVaTr.js","assets/ForcePasswordChangePage-BqndW0rn.js","assets/LoginPage-Bi1JxR13.js","assets/EmployeeDashboardPage-QBqY7M-l.js","assets/employeeApi-2L7kJ1yJ.js","assets/EmployeeDeliveriesPage-Dn5UCQJw.js","assets/deliveryApi-Dqqyvkdn.js","assets/EmployeePickupsPage-Bew8o3tq.js","assets/DailyPickupQueueView-6oITA-rV.js","assets/productApi-CCkO8Nea.js","assets/EmployeeProfilePage-Dxr3Q2XL.js","assets/employeePermissions-BXblGiIa.js","assets/CustomerHomePage-DXTR6C6e.js","assets/CustomerShell-CKyvSKBM.js","assets/customerPortalApi-q68j1LTx.js","assets/customerPortalDisplay-CXu6gbFR.js","assets/CustomerMilkRequestModal-2p-OZ_mf.js","assets/CustomerMyMilkPage-COeXJ2y8.js","assets/CustomerCalendarPage-D768P9AY.js","assets/CustomerProfilePage-BrWqlLLV.js","assets/CustomerBillsPage-DluIimJR.js","assets/nativeExternalHandoff-CP6kCTgv.js","assets/CustomerDetailPage-BTG_WrwN.js","assets/customerApi-B74mLZHQ.js","assets/shopEmployeeApi-DN_46NKe.js","assets/shopApi-Ca8nOvOi.js","assets/CustomerReactivateModal-D3ZHihXx.js","assets/customerSubscriptionApi-DcsYsqDe.js","assets/operationsApi-jQHR76Q3.js","assets/CustomerFormModal-B0yX_29V.js","assets/SubscriptionFormModal-Dq-W_Kc1.js","assets/AccountStatementModal-B1ke_UpV.js","assets/financeApi--q414UM-.js","assets/WhatsAppShareModal-DZXoxpe-.js","assets/InvoicePreviewModal-Bdt370hc.js","assets/PaymentFormModal-DmjTnm5v.js","assets/ReceiptPdfPreviewModal-uOqdHdIQ.js","assets/CustomerSubscriptionsOverviewPage-BmUTTwlQ.js","assets/CustomersListPage-DVT9Ks15.js","assets/CustomerCsvImportModal-CnriwVyR.js","assets/DailyRequirementsPage-728AqMkK.js","assets/DeliveriesPage-CKurWjrT.js","assets/EmployeeDetailPage-DjJ2_Le4.js","assets/EmployeesListPage-DsB7stvM.js","assets/ExpensesPage-t-ghEcLs.js","assets/FinanceReportsPage-BxD3Hss4.js","assets/InvoiceDetailPage-Do6R3osu.js","assets/InvoicePdfPreviewModal-GPeGSZSB.js","assets/MonthlyInvoicesPage-k6jLQJ1f.js","assets/PaymentDetailPage-BmgdHjYk.js","assets/PaymentsPage-M12Xg_TR.js","assets/OperationsCalendarPage-DxqB24SP.js","assets/PosFoundationPage-R80LimK-.js","assets/ProductsPage-B75hWQ3d.js","assets/ProductFormModal-BE40W4yH.js","assets/RoutesPage-HEDW_8wZ.js","assets/ShopDashboardPage-CFviFaVe.js","assets/ShopHolidaysPage-DL1jbb5C.js","assets/ShopMorePage-C7nU0R-l.js","assets/ShopOperationsPage-DPzVlS2T.js","assets/ShopOnboardingWizardPage-DqFB0sEA.js","assets/DocumentBrandingSection-DRqxHb8l.js","assets/ShopPickupsPage-DsVDzE6k.js","assets/ShopSettingsPage-JVK06Spv.js","assets/ShopSubscriptionPage-ByLGdXlm.js"])))=>i.map(i=>d[i]);
import { n as __toESM } from "./rolldown-runtime-CO0Nlsmt.js";
import { a as Route, c as useNavigate, d as require_client, i as Navigate, o as Routes, s as useLocation, t as BrowserRouter } from "./vendor-react-DoOFcoxV.js";
import { _ as focusManager, a as Query, b as useQueryClient, c as functionalUpdate, d as matchMutation, f as matchQuery, g as skipToken, h as resolveQueryValue, i as Mutation, l as hashKey, m as partialMatchKey, o as onlineManager, p as noop$1, s as notifyManager, u as hashQueryKeyByOptions, v as Subscribable, x as require_jsx_runtime, y as QueryClientProvider } from "./vendor-query-DAcqLUiE.js";
import { in as require_react } from "./vendor-icons-XJ-RXiJJ.js";
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// node_modules/i18next/dist/esm/i18next.js
var import_client = require_client();
var isString$1 = (obj) => typeof obj === "string";
var defer = () => {
	let res;
	let rej;
	const promise = new Promise((resolve, reject) => {
		res = resolve;
		rej = reject;
	});
	promise.resolve = res;
	promise.reject = rej;
	return promise;
};
var makeString = (object) => {
	if (object == null) return "";
	return String(object);
};
var isSafeLanguageCode = (code) => isString$1(code) && /^[A-Za-z0-9_@.-]{1,128}$/.test(code) && !code.includes("..") && ![
	"__proto__",
	"constructor",
	"prototype"
].includes(code);
var callbackApiOf = (plugin) => plugin?.callbackApi ?? plugin?.constructor?.callbackApi;
var copy = (a, s, t) => {
	a.forEach((m) => {
		if (s[m]) t[m] = s[m];
	});
};
var lastOfPathSeparatorRegExp = /###/g;
var cleanKey = (key) => key && key.includes("###") ? key.replace(lastOfPathSeparatorRegExp, ".") : key;
var canNotTraverseDeeper = (object) => !object || typeof object !== "object" && typeof object !== "function";
var getLastOfPath = (object, path, Empty) => {
	const stack = !isString$1(path) ? path : path.split(".");
	let stackIndex = 0;
	while (stackIndex < stack.length - 1) {
		if (canNotTraverseDeeper(object)) return {};
		const key = cleanKey(stack[stackIndex]);
		if (!object[key] && Empty) object[key] = new Empty();
		if (Object.prototype.hasOwnProperty.call(object, key)) object = object[key];
		else object = {};
		++stackIndex;
	}
	if (canNotTraverseDeeper(object)) return {};
	return {
		obj: object,
		k: cleanKey(stack[stackIndex])
	};
};
var setPath = (object, path, newValue) => {
	const { obj, k } = getLastOfPath(object, path, Object);
	if (obj !== void 0 && !(Array.isArray(obj) && k === "length") || path.length === 1) {
		obj[k] = newValue;
		return;
	}
	let e = path[path.length - 1];
	let p = path.slice(0, path.length - 1);
	let last = getLastOfPath(object, p, Object);
	while (last.obj === void 0 && p.length) {
		e = `${p[p.length - 1]}.${e}`;
		p = p.slice(0, p.length - 1);
		last = getLastOfPath(object, p, Object);
		if (last?.obj && typeof last.obj[`${last.k}.${e}`] !== "undefined") last.obj = void 0;
	}
	last.obj[`${last.k}.${e}`] = newValue;
};
var pushPath = (object, path, newValue, concat) => {
	const { obj, k } = getLastOfPath(object, path, Object);
	if (!Object.prototype.hasOwnProperty.call(obj, k) || !obj[k]) obj[k] = [];
	obj[k].push(newValue);
};
var getPath = (object, path) => {
	const { obj, k } = getLastOfPath(object, path);
	if (!obj) return void 0;
	if (!Object.prototype.hasOwnProperty.call(obj, k)) return void 0;
	return obj[k];
};
var getPathWithDefaults = (data, defaultData, key) => {
	const value = getPath(data, key);
	if (value !== void 0) return value;
	return getPath(defaultData, key);
};
var isLeaf = (value) => value === null || typeof value !== "object" || value instanceof String;
var deepExtend = (target, source, overwrite) => {
	for (const prop in source) if (prop !== "__proto__" && prop !== "constructor") {
		if (Object.prototype.hasOwnProperty.call(target, prop)) {
			if (isLeaf(target[prop]) || isLeaf(source[prop])) {
				if (overwrite) target[prop] = source[prop];
			} else deepExtend(target[prop], source[prop], overwrite);
		} else target[prop] = source[prop];
	}
	return target;
};
var regexEscape = (str) => str.replace(/[\-\[\]\/\{\}\(\)\*\+\?\.\\\^\$\|]/g, "\\$&");
var _entityMap = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
};
var escape$2 = (data) => {
	if (isString$1(data)) return data.replace(/[&<>"']/g, (s) => _entityMap[s]);
	return data;
};
var RegExpCache = class {
	constructor(capacity) {
		this.capacity = capacity;
		this.regExpMap = /* @__PURE__ */ new Map();
		this.regExpQueue = [];
	}
	getRegExp(pattern) {
		const regExpFromCache = this.regExpMap.get(pattern);
		if (regExpFromCache !== void 0) return regExpFromCache;
		const regExpNew = new RegExp(pattern);
		if (this.regExpQueue.length === this.capacity) this.regExpMap.delete(this.regExpQueue.shift());
		this.regExpMap.set(pattern, regExpNew);
		this.regExpQueue.push(pattern);
		return regExpNew;
	}
};
var chars = [
	" ",
	",",
	"?",
	"!",
	";"
];
var looksLikeObjectPathRegExpCache = new RegExpCache(20);
var looksLikeObjectPath = (key, nsSeparator, keySeparator) => {
	nsSeparator = nsSeparator || "";
	keySeparator = keySeparator || "";
	const possibleChars = chars.filter((c) => !nsSeparator.includes(c) && !keySeparator.includes(c));
	if (possibleChars.length === 0) return true;
	const r = looksLikeObjectPathRegExpCache.getRegExp(`(${possibleChars.map((c) => c === "?" ? "\\?" : c).join("|")})`);
	let matched = !r.test(key);
	if (!matched) {
		const ki = key.indexOf(keySeparator);
		if (ki > 0 && !r.test(key.substring(0, ki))) matched = true;
	}
	return matched;
};
var deepFind = (obj, path, keySeparator = ".") => {
	if (!obj) return void 0;
	if (obj[path]) {
		if (!Object.prototype.hasOwnProperty.call(obj, path)) return void 0;
		return obj[path];
	}
	if (!keySeparator) return Object.prototype.hasOwnProperty.call(obj, path) ? obj[path] : void 0;
	const tokens = path.split(keySeparator);
	let current = obj;
	for (let i = 0; i < tokens.length;) {
		if (!current || typeof current !== "object") return;
		let next;
		let nextPath = "";
		for (let j = i; j < tokens.length; ++j) {
			if (j !== i) nextPath += keySeparator;
			nextPath += tokens[j];
			next = current[nextPath];
			if ((typeof next === "function" || nextPath === "__proto__") && !Object.prototype.hasOwnProperty.call(current, nextPath)) next = void 0;
			if (next !== void 0) {
				if ([
					"string",
					"number",
					"boolean"
				].includes(typeof next) && j < tokens.length - 1) continue;
				i += j - i + 1;
				break;
			}
		}
		current = next;
	}
	return current;
};
var getCleanedCode = (code) => code?.replace(/_/g, "-");
var consoleLogger = {
	type: "logger",
	log(args) {
		this.output("log", args);
	},
	warn(args) {
		this.output("warn", args);
	},
	error(args) {
		this.output("error", args);
	},
	output(type, args) {
		console?.[type]?.apply?.(console, args);
	}
};
var Logger = class Logger {
	constructor(concreteLogger, options = {}) {
		this.init(concreteLogger, options);
	}
	init(concreteLogger, options = {}) {
		this.prefix = options.prefix || "i18next:";
		this.logger = concreteLogger || consoleLogger;
		this.options = options;
		this.debug = options.debug;
		this.seen = /* @__PURE__ */ new Set();
	}
	log(...args) {
		return this.forward(args, "log", "", true);
	}
	warn(...args) {
		return this.forward(args, "warn", "", true);
	}
	error(...args) {
		return this.forward(args, "error", "");
	}
	deprecate(...args) {
		return this.forward(args, "warn", "WARNING DEPRECATED: ", true);
	}
	once(key, lvl, ...args) {
		if (!this.debug || this.seen.has(key) || this.seen.size >= 1e3) return null;
		this.seen.add(key);
		return this[lvl](...args);
	}
	forward(args, lvl, prefix, debugOnly) {
		if (debugOnly && !this.debug) return null;
		args = args.map((a) => isString$1(a) ? a.replace(/[\r\n\x00-\x1F\x7F]/g, " ") : a);
		if (isString$1(args[0])) args[0] = `${prefix}${this.prefix} ${args[0]}`;
		return this.logger[lvl](args);
	}
	create(moduleName) {
		return new Logger(this.logger, {
			prefix: `${this.prefix}:${moduleName}:`,
			...this.options
		});
	}
	clone(options) {
		options = options || this.options;
		options.prefix = options.prefix || this.prefix;
		return new Logger(this.logger, options);
	}
};
var baseLogger = new Logger();
var onceListeners = /* @__PURE__ */ new WeakSet();
var EventEmitter = class {
	constructor() {
		this.observers = {};
	}
	on(events, listener) {
		events.split(" ").forEach((event) => {
			if (!this.observers[event]) this.observers[event] = /* @__PURE__ */ new Map();
			const numListeners = this.observers[event].get(listener) || 0;
			this.observers[event].set(listener, numListeners + 1);
		});
		return this;
	}
	off(events, listener) {
		(typeof events === "string" ? events.split(" ") : [events]).forEach((event) => {
			if (!this.observers[event]) return;
			if (!listener) {
				delete this.observers[event];
				return;
			}
			this.observers[event].delete(listener);
			if (onceListeners.has(listener)) this.observers[event].forEach((_, observer) => {
				if (observer.listener === listener) this.observers[event].delete(observer);
			});
		});
	}
	once(event, listener) {
		const wrapper = (...args) => {
			this.off(event, wrapper);
			listener(...args);
		};
		wrapper.listener = listener;
		onceListeners.add(listener);
		this.on(event, wrapper);
		return this;
	}
	emit(event, ...args) {
		if (this.observers[event]) Array.from(this.observers[event].entries()).forEach(([observer, numTimesAdded]) => {
			for (let i = 0; i < numTimesAdded; i++) observer(...args);
		});
		if (this.observers["*"]) Array.from(this.observers["*"].entries()).forEach(([observer, numTimesAdded]) => {
			for (let i = 0; i < numTimesAdded; i++) observer(event, ...args);
		});
	}
};
var nonEmptyBundles = /* @__PURE__ */ new WeakSet();
var assertSeparateArguments = (method, ...args) => {
	if (args.some((a) => !isString$1(a))) throw new TypeError(`${method}: pass language, namespace${method === "addResource" ? " and key" : ""} as separate strings; the dotted form ('en.translation.key') was removed in i18next v27`);
};
var ResourceStore = class extends EventEmitter {
	constructor(data, options = {
		ns: ["translation"],
		defaultNS: "translation"
	}, logger = baseLogger) {
		super();
		this.data = data || {};
		this.options = options;
		this.logger = logger.create("resourceStore");
		if (this.options.keySeparator === void 0) this.options.keySeparator = ".";
		if (this.options.ignoreJSONStructure === void 0) this.options.ignoreJSONStructure = true;
	}
	addNamespaces(ns) {
		if (!this.options.ns.includes(ns)) this.options.ns.push(ns);
	}
	removeNamespaces(ns) {
		const index = this.options.ns.indexOf(ns);
		if (index > -1) this.options.ns.splice(index, 1);
	}
	getResource(lng, ns, key, options = {}) {
		const keySeparator = options.keySeparator !== void 0 ? options.keySeparator : this.options.keySeparator;
		const ignoreJSONStructure = options.ignoreJSONStructure !== void 0 ? options.ignoreJSONStructure : this.options.ignoreJSONStructure;
		const path = [lng, ns];
		if (key) {
			if (Array.isArray(key)) path.push(...key);
			else if (isString$1(key) && keySeparator) path.push(...key.split(keySeparator));
			else path.push(key);
		}
		const result = getPath(this.data, path);
		if (result != null || !ignoreJSONStructure || !isString$1(key)) return result;
		return deepFind(this.data?.[lng]?.[ns], key, keySeparator);
	}
	addResource(lng, ns, key, value, options = { silent: false }) {
		assertSeparateArguments("addResource", lng, ns, key);
		const keySeparator = options.keySeparator !== void 0 ? options.keySeparator : this.options.keySeparator;
		let path = [lng, ns];
		if (key) path = path.concat(keySeparator ? key.split(keySeparator) : key);
		this.addNamespaces(ns);
		setPath(this.data, path, value);
		if (!options.silent) this.emit("added", lng, ns, key, value);
	}
	addResources(lng, ns, resources, options = { silent: false }) {
		assertSeparateArguments("addResources", lng, ns);
		Object.keys(resources || {}).forEach((m) => {
			if (m === "__proto__" || m === "constructor") return;
			this.addResource(lng, ns, m, resources[m], { silent: true });
		});
		if (!options.silent) this.emit("added", lng, ns, resources);
	}
	addResourceBundle(lng, ns, resources, deep, overwrite, options = {
		silent: false,
		skipCopy: false
	}) {
		assertSeparateArguments("addResourceBundle", lng, ns);
		const path = [lng, ns];
		this.addNamespaces(ns);
		let pack = getPath(this.data, path) || {};
		if (!options.skipCopy) resources = JSON.parse(JSON.stringify(resources));
		if (deep) deepExtend(pack, resources, overwrite);
		else pack = {
			...pack,
			...resources
		};
		setPath(this.data, path, pack);
		if (!options.silent) this.emit("added", lng, ns, resources);
	}
	removeResourceBundle(lng, ns) {
		if (this.hasResourceBundle(lng, ns)) delete this.data[lng][ns];
		this.removeNamespaces(ns);
		this.emit("removed", lng, ns);
	}
	hasResourceBundle(lng, ns) {
		return this.getResource(lng, ns) !== void 0;
	}
	getResourceBundle(lng, ns) {
		if (!ns) ns = this.options.defaultNS;
		return this.getResource(lng, ns);
	}
	getDataByLanguage(lng) {
		return this.data[lng];
	}
	hasLanguageSomeTranslations(lng) {
		const data = this.getDataByLanguage(lng);
		return !!(data && Object.keys(data) || []).find((v) => {
			const bundle = data[v];
			if (nonEmptyBundles.has(bundle)) return true;
			if (!bundle || Object.keys(bundle).length === 0) return false;
			if (typeof bundle === "object") nonEmptyBundles.add(bundle);
			return true;
		});
	}
	toJSON() {
		return this.data;
	}
};
var PATH_KEY = Symbol("i18next/PATH_KEY");
function createProxy() {
	const state = [];
	const handler = Object.create(null);
	let proxy;
	handler.get = (target, key) => {
		proxy?.revoke?.();
		if (key === PATH_KEY) return state;
		state.push(key);
		proxy = Proxy.revocable(target, handler);
		return proxy.proxy;
	};
	return Proxy.revocable(Object.create(null), handler).proxy;
}
function keysFromSelector(selector, opts) {
	const { [PATH_KEY]: path } = selector(createProxy());
	const keySeparator = opts?.keySeparator || ".";
	const nsSeparator = opts?.nsSeparator ?? ":";
	const strict = opts?.enableSelector === "strict";
	if (path.length > 1 && nsSeparator) {
		const ns = opts?.ns;
		const nsList = strict ? Array.isArray(ns) ? ns : ns ? [ns] : null : Array.isArray(ns) ? ns : null;
		if (nsList) {
			if ((strict ? nsList : nsList.length > 1 ? nsList.slice(1) : []).includes(path[0])) return `${path[0]}${nsSeparator}${path.slice(1).join(keySeparator)}`;
		}
	}
	return path.join(keySeparator);
}
var isZeroCount = (count) => count === 0 || typeof count === "bigint" && !count;
var shouldHandleAsObject = (res) => !isString$1(res) && typeof res !== "boolean" && typeof res !== "number";
var Translator = class Translator extends EventEmitter {
	constructor(services, options = {}) {
		super();
		copy([
			"resourceStore",
			"languageUtils",
			"pluralResolver",
			"interpolator",
			"backendConnector",
			"i18nFormat",
			"utils",
			"postProcessors"
		], services, this);
		this.options = options;
		if (this.options.keySeparator === void 0) this.options.keySeparator = ".";
		this.logger = (services.logger || baseLogger).create("translator");
		this.checkedLoadedFor = {};
	}
	changeLanguage(lng) {
		if (lng) this.language = lng;
	}
	exists(key, o = { interpolation: {} }) {
		const opt = { ...o };
		if (key == null) return false;
		const resolved = this.resolve(key, opt);
		if (resolved?.res === void 0) return false;
		const isObject = shouldHandleAsObject(resolved.res);
		if (opt.returnObjects === false && isObject) return false;
		return true;
	}
	extractFromKey(key, opt) {
		let nsSeparator = opt.nsSeparator !== void 0 ? opt.nsSeparator : this.options.nsSeparator;
		if (nsSeparator === void 0) nsSeparator = ":";
		const keySeparator = opt.keySeparator !== void 0 ? opt.keySeparator : this.options.keySeparator;
		let namespaces = opt.ns || this.options.defaultNS || [];
		const wouldCheckForNsInKey = nsSeparator && key.includes(nsSeparator);
		const seemsNaturalLanguage = wouldCheckForNsInKey && !this.options.userDefinedKeySeparator && !opt.keySeparator && !this.options.userDefinedNsSeparator && !opt.nsSeparator && !looksLikeObjectPath(key, nsSeparator, keySeparator);
		if (wouldCheckForNsInKey && !seemsNaturalLanguage) {
			const m = key.match(this.interpolator.nestingRegexp);
			if (m && m.length > 0) return {
				key,
				namespaces: isString$1(namespaces) ? [namespaces] : namespaces
			};
			const parts = key.split(nsSeparator);
			if (nsSeparator !== keySeparator || nsSeparator === keySeparator && this.options.ns.includes(parts[0])) namespaces = parts.shift();
			key = parts.join(keySeparator === false ? nsSeparator : keySeparator);
		}
		return {
			key,
			namespaces: isString$1(namespaces) ? [namespaces] : namespaces
		};
	}
	translate(keys, o, lastKey) {
		let opt = typeof o === "object" ? { ...o } : o;
		if (typeof opt !== "object" && this.options.overloadTranslationOptionHandler) opt = this.options.overloadTranslationOptionHandler(arguments);
		if (typeof opt === "object") opt = { ...opt };
		if (!opt) opt = {};
		if (keys == null) return "";
		if (typeof keys === "function") keys = keysFromSelector(keys, {
			...this.options,
			...opt
		});
		if (!Array.isArray(keys)) keys = [String(keys)];
		keys = keys.map((k) => typeof k === "function" ? keysFromSelector(k, {
			...this.options,
			...opt
		}) : String(k));
		const returnDetails = opt.returnDetails !== void 0 ? opt.returnDetails : this.options.returnDetails;
		const keySeparator = opt.keySeparator !== void 0 ? opt.keySeparator : this.options.keySeparator;
		const { key, namespaces } = this.extractFromKey(keys[keys.length - 1], opt);
		const namespace = namespaces[namespaces.length - 1];
		let nsSeparator = opt.nsSeparator !== void 0 ? opt.nsSeparator : this.options.nsSeparator;
		if (nsSeparator === void 0) nsSeparator = ":";
		const lng = opt.lng || this.language;
		const appendNamespaceToCIMode = opt.appendNamespaceToCIMode || this.options.appendNamespaceToCIMode;
		if (lng?.toLowerCase() === "cimode") {
			if (appendNamespaceToCIMode) {
				if (returnDetails) return {
					res: `${namespace}${nsSeparator}${key}`,
					usedKey: key,
					exactUsedKey: key,
					usedLng: lng,
					usedNS: namespace,
					usedParams: this.getUsedParamsDetails(opt)
				};
				return `${namespace}${nsSeparator}${key}`;
			}
			if (returnDetails) return {
				res: key,
				usedKey: key,
				exactUsedKey: key,
				usedLng: lng,
				usedNS: namespace,
				usedParams: this.getUsedParamsDetails(opt)
			};
			return key;
		}
		const resolved = this.resolve(keys, opt);
		let res = resolved?.res;
		const resUsedKey = resolved?.usedKey || key;
		const resExactUsedKey = resolved?.exactUsedKey || key;
		const noObject = [
			"[object Number]",
			"[object Function]",
			"[object RegExp]"
		];
		const joinArrays = opt.joinArrays !== void 0 ? opt.joinArrays : this.options.joinArrays;
		const handleAsObjectInI18nFormat = !this.i18nFormat || this.i18nFormat.handleAsObject;
		const needsPluralHandling = opt.count !== void 0 && !isString$1(opt.count);
		const hasDefaultValue = Translator.hasDefaultValue(opt);
		const defaultValueSuffix = needsPluralHandling ? this.pluralResolver.getSuffix(lng, opt.count, opt) : "";
		const defaultValueSuffixOrdinalFallback = opt.ordinal && needsPluralHandling ? this.pluralResolver.getSuffix(lng, opt.count, { ordinal: false }) : "";
		const needsZeroSuffixLookup = needsPluralHandling && !opt.ordinal && isZeroCount(opt.count);
		const sep = this.options.pluralSeparator;
		const otherDefaultValue = opt.defaultValue ?? (needsPluralHandling ? opt[`defaultValue${opt.ordinal ? `${sep}ordinal${sep}` : sep}other`] : void 0);
		const countDefaultValue = opt[`defaultValue${defaultValueSuffix}`] ?? opt[`defaultValue${defaultValueSuffixOrdinalFallback}`] ?? otherDefaultValue;
		const defaultValue = (needsZeroSuffixLookup ? opt[`defaultValue${sep}zero`] : void 0) ?? countDefaultValue;
		let resForObjHndl = res;
		if (handleAsObjectInI18nFormat && !res && hasDefaultValue) resForObjHndl = defaultValue;
		const handleAsObject = shouldHandleAsObject(resForObjHndl);
		const resType = Object.prototype.toString.apply(resForObjHndl);
		const isObjectHit = handleAsObjectInI18nFormat && resForObjHndl && handleAsObject && !noObject.includes(resType) && !(isString$1(joinArrays) && Array.isArray(resForObjHndl));
		const objectNotReturned = isObjectHit && !opt.returnObjects && !this.options.returnObjects;
		if (objectNotReturned && this.options.returnedObjectHandler) {
			const r = this.options.returnedObjectHandler(resUsedKey, resForObjHndl, {
				...opt,
				ns: namespaces
			});
			if (returnDetails) {
				resolved.res = r;
				resolved.usedParams = this.getUsedParamsDetails(opt);
				return resolved;
			}
			return r;
		}
		if (objectNotReturned) this.logger.warn("accessing an object - but returnObjects options is not enabled!");
		if (isObjectHit && !objectNotReturned) {
			if (keySeparator) {
				const resTypeIsArray = Array.isArray(resForObjHndl);
				const copy = resTypeIsArray ? [] : {};
				const newKeyToUse = resTypeIsArray ? resExactUsedKey : resUsedKey;
				for (const m in resForObjHndl) if (Object.prototype.hasOwnProperty.call(resForObjHndl, m)) {
					const deepKey = `${newKeyToUse}${keySeparator}${m}`;
					if (hasDefaultValue && !res) copy[m] = this.translate(deepKey, {
						...opt,
						defaultValue: shouldHandleAsObject(defaultValue) ? defaultValue[m] : void 0,
						joinArrays: false,
						ns: namespaces
					});
					else copy[m] = this.translate(deepKey, {
						...opt,
						joinArrays: false,
						ns: namespaces
					});
					if (copy[m] === deepKey) copy[m] = resForObjHndl[m];
				}
				res = copy;
			}
		} else if (handleAsObjectInI18nFormat && isString$1(joinArrays) && Array.isArray(res)) {
			res = res.join(joinArrays);
			if (res) res = this.extendTranslation(res, keys, opt, resolved, lastKey);
		} else {
			let usedDefault = false;
			let usedKey = false;
			if (objectNotReturned) res = void 0;
			if (!this.isValidLookup(res) && hasDefaultValue && !(objectNotReturned && shouldHandleAsObject(defaultValue))) {
				usedDefault = true;
				res = defaultValue;
			}
			if (!this.isValidLookup(res) && !(usedDefault && res === "")) {
				usedKey = true;
				res = key;
			}
			const resForMissing = (opt.missingKeyNoValueFallbackToKey || this.options.missingKeyNoValueFallbackToKey) && usedKey ? void 0 : res;
			const updateMissing = hasDefaultValue && defaultValue !== res && this.options.updateMissing;
			if (!objectNotReturned && (usedKey || usedDefault || updateMissing)) {
				this.logger.log(updateMissing ? "updateKey" : "missingKey", lng, namespace, needsPluralHandling && !updateMissing ? `${key}${this.pluralResolver.getSuffix(lng, opt.count, opt)}` : key, updateMissing ? defaultValue : res);
				if (keySeparator && this.logger.debug) {
					const fk = this.resolve(key, {
						...opt,
						keySeparator: false
					});
					if (fk && fk.res) this.logger.warn("Seems the loaded translations were in flat JSON format instead of nested. Either set keySeparator: false on init or make sure your translations are published in nested format.");
				}
				let lngs = [];
				const fallbackLngs = this.languageUtils.getFallbackCodes(this.options.fallbackLng, opt.lng || this.language);
				if (this.options.saveMissingTo === "fallback" && fallbackLngs && fallbackLngs[0]) for (let i = 0; i < fallbackLngs.length; i++) lngs.push(fallbackLngs[i]);
				else if (this.options.saveMissingTo === "all") lngs = this.languageUtils.toResolveHierarchy(opt.lng || this.language);
				else lngs.push(opt.lng || this.language);
				const send = (l, k, specificDefaultValue) => {
					const defaultForMissing = hasDefaultValue && specificDefaultValue !== res ? specificDefaultValue : resForMissing;
					if (this.options.missingKeyHandler) this.options.missingKeyHandler(l, namespace, k, defaultForMissing, updateMissing, opt);
					else if (this.backendConnector?.saveMissing) this.backendConnector.saveMissing(l, namespace, k, defaultForMissing, updateMissing, opt, void 0, this.utils?.hasLoadedNamespace);
					this.emit("missingKey", l, namespace, k, res);
				};
				if (this.options.saveMissing) {
					if (this.options.saveMissingPlurals && needsPluralHandling) lngs.forEach((language) => {
						const suffixes = this.pluralResolver.getSuffixes(language, opt);
						const zeroDefaultValue = opt[`defaultValue${sep}zero`];
						if (needsZeroSuffixLookup && zeroDefaultValue !== void 0 && zeroDefaultValue !== null && !suffixes.includes(`${sep}zero`)) suffixes.push(`${sep}zero`);
						suffixes.forEach((suffix) => {
							send([language], key + suffix, opt[`defaultValue${suffix}`] ?? (suffix === defaultValueSuffix ? countDefaultValue : otherDefaultValue) ?? defaultValue);
						});
					});
					else send(lngs, key, defaultValue);
				}
			}
			res = this.extendTranslation(res, keys, opt, resolved, lastKey);
			if (usedKey && res === key && this.options.appendNamespaceToMissingKey) res = `${namespace}${nsSeparator}${key}`;
			if ((usedKey || usedDefault) && this.options.parseMissingKeyHandler) res = this.options.parseMissingKeyHandler(this.options.appendNamespaceToMissingKey ? `${namespace}${nsSeparator}${key}` : key, usedDefault ? res : void 0, opt);
		}
		if (returnDetails) {
			resolved.res = res;
			resolved.usedParams = this.getUsedParamsDetails(opt);
			return resolved;
		}
		return res;
	}
	extendTranslation(res, key, opt, resolved, lastKey) {
		if (this.i18nFormat?.parse) res = this.i18nFormat.parse(res, {
			...this.options.interpolation.defaultVariables,
			...opt
		}, opt.lng || this.language || resolved.usedLng, resolved.usedNS, resolved.usedKey, { resolved });
		else if (!opt.skipInterpolation) {
			if (opt.interpolation) this.interpolator.init({
				...opt,
				interpolation: {
					...this.options.interpolation,
					...opt.interpolation
				}
			});
			const skipOnVariables = isString$1(res) && (opt?.interpolation?.skipOnVariables !== void 0 ? opt.interpolation.skipOnVariables : this.options.interpolation.skipOnVariables);
			let nestBef;
			if (skipOnVariables) {
				const nb = res.includes(this.interpolator.nestingPrefixText) ? res.match(this.interpolator.nestingRegexp) : null;
				nestBef = nb && nb.length;
			}
			let data = opt.replace && !isString$1(opt.replace) ? opt.replace : opt;
			if (this.options.interpolation.defaultVariables) data = {
				...this.options.interpolation.defaultVariables,
				...data
			};
			res = this.interpolator.interpolate(res, data, opt.lng || this.language || resolved.usedLng, opt);
			if (skipOnVariables) {
				const na = res.includes(this.interpolator.nestingPrefixText) ? res.match(this.interpolator.nestingRegexp) : null;
				const nestAft = na && na.length;
				if (nestBef < nestAft) opt.nest = false;
			}
			if (!opt.lng && resolved && resolved.res) opt.lng = this.language || resolved.usedLng;
			if (opt.nest !== false) res = this.interpolator.nest(res, (...args) => {
				if (lastKey?.[0] === args[0] && !opt.context) {
					this.logger.warn(`It seems you are nesting recursively key: ${args[0]} in key: ${key[0]}`);
					return null;
				}
				return this.translate(...args, key);
			}, opt);
			if (opt.interpolation) this.interpolator.reset();
		}
		const postProcess = opt.postProcess || this.options.postProcess;
		const postProcessorNames = isString$1(postProcess) ? [postProcess] : postProcess;
		if (res != null && postProcessorNames?.length && opt.applyPostProcessor !== false) {
			const ppOptions = this.options?.postProcessPassResolved ? {
				i18nResolved: {
					...resolved,
					usedParams: this.getUsedParamsDetails(opt)
				},
				...opt
			} : opt;
			postProcessorNames.forEach((name) => {
				const processor = this.postProcessors?.[name];
				if (!processor) {
					this.logger.once(`postProcess:${name}`, "warn", `postProcess: '${name}' is not registered on this i18next instance; call use() with it on this instance`);
					return;
				}
				res = processor.process(res, key, ppOptions, this) ?? res;
			});
		}
		return res;
	}
	resolve(keys, opt = {}) {
		let found;
		let usedKey;
		let exactUsedKey;
		let usedLng;
		let usedNS;
		if (isString$1(keys)) keys = [keys];
		if (Array.isArray(keys)) keys = keys.map((k) => typeof k === "function" ? keysFromSelector(k, {
			...this.options,
			...opt
		}) : k);
		keys.forEach((k) => {
			if (this.isValidLookup(found)) return;
			const extracted = this.extractFromKey(k, opt);
			const key = extracted.key;
			usedKey = key;
			let namespaces = extracted.namespaces;
			if (this.options.fallbackNS) namespaces = namespaces.concat(this.options.fallbackNS);
			const needsPluralHandling = opt.count !== void 0 && !isString$1(opt.count);
			const needsZeroSuffixLookup = needsPluralHandling && !opt.ordinal && isZeroCount(opt.count);
			const needsContextHandling = opt.context !== void 0 && (isString$1(opt.context) || typeof opt.context === "number") && opt.context !== "";
			const codes = opt.lngs ? opt.lngs : this.languageUtils.toResolveHierarchy(opt.lng || this.language, opt.fallbackLng);
			namespaces.forEach((ns) => {
				if (this.isValidLookup(found)) return;
				usedNS = ns;
				if (!this.checkedLoadedFor[`${codes[0]}-${ns}`] && this.utils?.hasLoadedNamespace && !this.utils?.hasLoadedNamespace(usedNS)) {
					this.checkedLoadedFor[`${codes[0]}-${ns}`] = true;
					this.logger.warn(`key "${usedKey}" for languages "${codes.join(", ")}" won't get resolved as namespace "${usedNS}" was not yet loaded`, "This means something IS WRONG in your setup. You access the t function before i18next.init / i18next.loadNamespace / i18next.changeLanguage was done. Wait for the callback or Promise to resolve before accessing it!!!");
				}
				codes.forEach((code) => {
					if (this.isValidLookup(found)) return;
					usedLng = code;
					const finalKeys = [key];
					if (this.i18nFormat?.addLookupKeys) this.i18nFormat.addLookupKeys(finalKeys, key, code, ns, opt);
					else {
						let pluralSuffix;
						if (needsPluralHandling) pluralSuffix = this.pluralResolver.getSuffix(code, opt.count, opt);
						const zeroSuffix = `${this.options.pluralSeparator}zero`;
						const ordinalPrefix = `${this.options.pluralSeparator}ordinal${this.options.pluralSeparator}`;
						if (needsPluralHandling) {
							if (opt.ordinal && pluralSuffix.startsWith(ordinalPrefix)) finalKeys.push(key + pluralSuffix.replace(ordinalPrefix, this.options.pluralSeparator));
							finalKeys.push(key + pluralSuffix);
							if (needsZeroSuffixLookup) finalKeys.push(key + zeroSuffix);
						}
						if (needsContextHandling) {
							const contextKey = `${key}${this.options.contextSeparator || "_"}${opt.context}`;
							finalKeys.push(contextKey);
							if (needsPluralHandling) {
								if (opt.ordinal && pluralSuffix.startsWith(ordinalPrefix)) finalKeys.push(contextKey + pluralSuffix.replace(ordinalPrefix, this.options.pluralSeparator));
								finalKeys.push(contextKey + pluralSuffix);
								if (needsZeroSuffixLookup) finalKeys.push(contextKey + zeroSuffix);
							}
						}
						if (needsPluralHandling) {
							const otherSuffix = `${opt.ordinal ? ordinalPrefix : this.options.pluralSeparator}other`;
							if (pluralSuffix !== otherSuffix) {
								if (needsContextHandling) finalKeys.unshift(`${key}${this.options.contextSeparator || "_"}${opt.context}${otherSuffix}`);
								finalKeys.unshift(key + otherSuffix);
							}
						}
					}
					let possibleKey;
					while (possibleKey = finalKeys.pop()) if (!this.isValidLookup(found)) {
						exactUsedKey = possibleKey;
						found = this.getResource(code, ns, possibleKey, opt);
					}
				});
			});
		});
		return {
			res: found,
			usedKey,
			exactUsedKey,
			usedLng,
			usedNS
		};
	}
	isValidLookup(res) {
		return res !== void 0 && !(!this.options.returnNull && res === null) && !(!this.options.returnEmptyString && res === "");
	}
	getResource(code, ns, key, options = {}) {
		if (this.i18nFormat?.getResource) return this.i18nFormat.getResource(code, ns, key, options);
		return this.resourceStore.getResource(code, ns, key, options);
	}
	getUsedParamsDetails(options = {}) {
		const optionsKeys = [
			"defaultValue",
			"ordinal",
			"context",
			"replace",
			"lng",
			"lngs",
			"fallbackLng",
			"ns",
			"keySeparator",
			"nsSeparator",
			"returnObjects",
			"returnDetails",
			"joinArrays",
			"postProcess",
			"interpolation"
		];
		const useOptionsReplaceForData = options.replace && !isString$1(options.replace);
		let data = useOptionsReplaceForData ? options.replace : options;
		if (useOptionsReplaceForData && typeof options.count !== "undefined") data = {
			...data,
			count: options.count
		};
		if (this.options.interpolation.defaultVariables) data = {
			...this.options.interpolation.defaultVariables,
			...data
		};
		if (!useOptionsReplaceForData) {
			data = { ...data };
			for (const key of optionsKeys) delete data[key];
		}
		return data;
	}
	static hasDefaultValue(options) {
		const prefix = "defaultValue";
		for (const option in options) if (Object.prototype.hasOwnProperty.call(options, option) && option.startsWith(prefix) && void 0 !== options[option]) return true;
		return false;
	}
};
var LanguageUtil = class {
	constructor(options, logger = baseLogger) {
		this.options = options;
		this.supportedLngs = this.options.supportedLngs || false;
		this.logger = logger.create("languageUtils");
		this.resolveHierarchyCache = {};
		this.formattedCodes = /* @__PURE__ */ new Map();
	}
	clearCache() {
		this.resolveHierarchyCache = {};
		this.formattedCodes.clear();
	}
	getScriptPartFromCode(code) {
		code = getCleanedCode(code);
		if (!code || !code.includes("-")) return null;
		const p = code.split("-");
		if (p.length === 2) return null;
		p.pop();
		if (p[p.length - 1].toLowerCase() === "x") return null;
		return this.formatLanguageCode(p.join("-"));
	}
	getLanguagePartFromCode(code) {
		code = getCleanedCode(code);
		if (!code) return code;
		if (!code.includes("-")) return this.formatLanguageCode(code);
		const p = code.split("-");
		return this.formatLanguageCode(p[0]);
	}
	formatLanguageCode(code) {
		if (!isString$1(code)) return code;
		let formatted = this.formattedCodes.get(code);
		if (formatted !== void 0) return formatted;
		formatted = this.formatUncached(code);
		if (this.formattedCodes.size >= 1e3) this.formattedCodes.clear();
		this.formattedCodes.set(code, formatted);
		return formatted;
	}
	formatUncached(code) {
		const hasSubtags = code.includes("-");
		if (hasSubtags || this.options.cleanCode !== false) {
			let canonical;
			try {
				canonical = Intl.getCanonicalLocales(code)[0];
			} catch (e) {}
			if (canonical && (hasSubtags || canonical.toLowerCase() === code.toLowerCase())) return this.options.lowerCaseLng ? canonical.toLowerCase() : canonical;
			if (canonical) return code.toLowerCase();
		}
		return this.options.lowerCaseLng || this.options.cleanCode && !hasSubtags ? code.toLowerCase() : code;
	}
	isSupportedCode(code) {
		if (this.options.load === "languageOnly" || this.options.nonExplicitSupportedLngs) code = this.getLanguagePartFromCode(code);
		if (!this.supportedLngs || !this.supportedLngs.length) return true;
		if (!Array.isArray(this.supportedLngs)) return this.supportedLngs.includes(code);
		const formatted = this.formatLanguageCode(code);
		return this.supportedLngs.some((supportedLng) => this.formatLanguageCode(supportedLng) === formatted);
	}
	getBestMatchFromCodes(codes) {
		if (!codes) return null;
		let found;
		codes.forEach((code) => {
			if (found) return;
			const cleanedLng = this.formatLanguageCode(code);
			if (!this.options.supportedLngs || this.isSupportedCode(cleanedLng)) found = cleanedLng;
		});
		if (!found && this.options.supportedLngs) codes.forEach((code) => {
			if (found) return;
			const lngScOnly = this.getScriptPartFromCode(code);
			if (this.isSupportedCode(lngScOnly)) return found = lngScOnly;
			const lngOnly = this.getLanguagePartFromCode(code);
			if (this.isSupportedCode(lngOnly)) return found = lngOnly;
			found = this.options.supportedLngs.map((supportedLng) => this.formatLanguageCode(supportedLng)).find((supportedLng) => {
				if (supportedLng === lngOnly) return true;
				if (!supportedLng.includes("-") && !lngOnly.includes("-")) return false;
				if (supportedLng.includes("-") && !lngOnly.includes("-") && supportedLng.slice(0, supportedLng.indexOf("-")) === lngOnly) return true;
				return false;
			});
		});
		if (!found) found = this.getFallbackCodes(this.options.fallbackLng)[0];
		return found;
	}
	getFallbackCodes(fallbacks, code) {
		if (!fallbacks) return [];
		if (typeof fallbacks === "function") fallbacks = fallbacks(code);
		if (isString$1(fallbacks)) fallbacks = [fallbacks];
		if (Array.isArray(fallbacks)) return fallbacks;
		const getOwnFallback = (key) => Object.prototype.hasOwnProperty.call(fallbacks, key) ? fallbacks[key] : void 0;
		if (!code) return getOwnFallback("default") || [];
		let found = getOwnFallback(code);
		if (!found) found = getOwnFallback(this.getScriptPartFromCode(code));
		if (!found) found = getOwnFallback(this.formatLanguageCode(code));
		if (!found) found = getOwnFallback(this.getLanguagePartFromCode(code));
		if (!found) found = getOwnFallback("default");
		return found || [];
	}
	toResolveHierarchy(code, fallbackCode) {
		const fallbackLng = this.options.fallbackLng;
		const fallbackLngKey = Array.isArray(fallbackLng) ? fallbackLng.join("|") : fallbackLng;
		if (fallbackLngKey !== this._cachedFallbackLng) {
			this.resolveHierarchyCache = {};
			this._cachedFallbackLng = fallbackLngKey;
		}
		const hasCacheableFallback = fallbackCode === void 0 || fallbackCode === false || isString$1(fallbackCode);
		const usesUncacheableOptionsFallback = fallbackCode === void 0 && typeof this.options.fallbackLng === "function";
		const cacheable = isString$1(code) && hasCacheableFallback && !usesUncacheableOptionsFallback;
		let cacheKey = null;
		if (cacheable) {
			let fallbackCacheKey;
			if (fallbackCode === void 0) fallbackCacheKey = "undefined";
			else if (fallbackCode === false) fallbackCacheKey = "boolean:false";
			else fallbackCacheKey = `string:${fallbackCode}`;
			cacheKey = `${code.length}:${code}|${fallbackCacheKey}`;
		}
		if (cacheKey !== null) {
			const cached = this.resolveHierarchyCache[cacheKey];
			if (cached !== void 0) return cached.slice();
		}
		const fallbackCodes = this.getFallbackCodes((fallbackCode === false ? [] : fallbackCode) || this.options.fallbackLng || [], code);
		const codes = [];
		const addCode = (c) => {
			if (!c) return;
			if (this.isSupportedCode(c)) codes.push(c);
			else this.logger.warn(`rejecting language code not found in supportedLngs: ${c}`);
		};
		if (isString$1(code) && (code.includes("-") || code.includes("_"))) {
			if (this.options.load !== "languageOnly") addCode(this.formatLanguageCode(code));
			if (this.options.load !== "languageOnly" && this.options.load !== "currentOnly") addCode(this.getScriptPartFromCode(code));
			if (this.options.load !== "currentOnly") addCode(this.getLanguagePartFromCode(code));
		} else if (isString$1(code)) addCode(this.formatLanguageCode(code));
		fallbackCodes.forEach((fc) => {
			const formattedFc = this.formatLanguageCode(fc);
			if (!codes.includes(formattedFc)) addCode(formattedFc);
		});
		if (cacheKey !== null) {
			if (Object.keys(this.resolveHierarchyCache).length >= 1e3) this.resolveHierarchyCache = {};
			this.resolveHierarchyCache[cacheKey] = codes;
			return codes.slice();
		}
		return codes;
	}
};
var suffixesOrder = {
	zero: 0,
	one: 1,
	two: 2,
	few: 3,
	many: 4,
	other: 5
};
var dummyRule = {
	select: (count) => count === 1 ? "one" : "other",
	resolvedOptions: () => ({ pluralCategories: ["one", "other"] })
};
var PluralResolver = class {
	constructor(languageUtils, options = {}, logger = baseLogger) {
		this.languageUtils = languageUtils;
		this.options = options;
		this.logger = logger.create("pluralResolver");
		this.pluralRulesCache = {};
	}
	clearCache() {
		this.pluralRulesCache = {};
	}
	getRule(code, options = {}) {
		const cleanedCode = getCleanedCode(code === "dev" ? "en" : code);
		const type = options.ordinal ? "ordinal" : "cardinal";
		const cacheKey = JSON.stringify({
			cleanedCode,
			type
		});
		if (cacheKey in this.pluralRulesCache) return this.pluralRulesCache[cacheKey];
		let rule;
		try {
			rule = new Intl.PluralRules(cleanedCode, { type });
		} catch (err) {
			if (typeof Intl === "undefined") {
				this.logger.error("No Intl support, please use an Intl polyfill!");
				return dummyRule;
			}
			if (!code.match(/-|_/)) return dummyRule;
			const lngPart = this.languageUtils.getLanguagePartFromCode(code);
			rule = this.getRule(lngPart, options);
		}
		if (Object.keys(this.pluralRulesCache).length >= 1e3) this.pluralRulesCache = {};
		this.pluralRulesCache[cacheKey] = rule;
		return rule;
	}
	needsPlural(code, options = {}) {
		let rule = this.getRule(code, options);
		if (!rule) rule = this.getRule("dev", options);
		return rule?.resolvedOptions().pluralCategories.length > 1;
	}
	getPluralFormsOfKey(code, key, options = {}) {
		return this.getSuffixes(code, options).map((suffix) => `${key}${suffix}`);
	}
	getSuffixes(code, options = {}) {
		let rule = this.getRule(code, options);
		if (!rule) rule = this.getRule("dev", options);
		if (!rule) return [];
		return rule.resolvedOptions().pluralCategories.sort((pluralCategory1, pluralCategory2) => suffixesOrder[pluralCategory1] - suffixesOrder[pluralCategory2]).map((pluralCategory) => `${this.options.prepend}${options.ordinal ? `ordinal${this.options.prepend}` : ""}${pluralCategory}`);
	}
	getSuffix(code, count, options = {}) {
		const rule = this.getRule(code, options);
		if (rule) {
			const n = typeof count === "bigint" ? Number(count) : count;
			return `${this.options.prepend}${options.ordinal ? `ordinal${this.options.prepend}` : ""}${rule.select(n)}`;
		}
		this.logger.warn(`no plural rule found for: ${code}`);
		return this.getSuffix("dev", count, options);
	}
};
var deepFindWithDefaults = (data, defaultData, key, keySeparator = ".", ignoreJSONStructure = true) => {
	let path = getPathWithDefaults(data, defaultData, key);
	if (path == null && ignoreJSONStructure && isString$1(key)) {
		path = deepFind(data, key, keySeparator);
		if (path === void 0) path = deepFind(defaultData, key, keySeparator);
	}
	return path;
};
var escapeNestingOptionsValue = (value) => makeString(value).replace(/["'\\&<>\u0000-\u001f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
var Interpolator = class {
	constructor(options = {}, logger = baseLogger) {
		this.logger = logger.create("interpolator");
		this.options = options;
		this.format = options?.interpolation?.format || ((value) => value);
		this.init(options);
	}
	init(options = {}) {
		if (!options.interpolation) options.interpolation = { escapeValue: true };
		const { escape: escape$1, escapeValue, useRawValueToEscape, prefix, suffix, formatSeparator, unescapeSuffix, unescapePrefix, nestingPrefix, nestingSuffix, nestingOptionsSeparator, maxReplaces, alwaysFormat } = options.interpolation;
		this.escape = escape$1 !== void 0 ? escape$1 : escape$2;
		this.escapeValue = escapeValue !== void 0 ? escapeValue : true;
		this.useRawValueToEscape = useRawValueToEscape !== void 0 ? useRawValueToEscape : false;
		this.prefix = prefix ? regexEscape(prefix) : "{{";
		this.suffix = suffix ? regexEscape(suffix) : "}}";
		this.formatSeparator = formatSeparator || ",";
		this.unescapePrefix = unescapeSuffix ? "" : unescapePrefix ? regexEscape(unescapePrefix) : "-";
		this.unescapeSuffix = this.unescapePrefix ? "" : unescapeSuffix ? regexEscape(unescapeSuffix) : "";
		this.prefixText = prefix || "{{";
		this.nestingPrefixText = nestingPrefix || "$t(";
		this.nestingPrefix = regexEscape(nestingPrefix || "$t(");
		this.nestingSuffix = regexEscape(nestingSuffix || ")");
		this.nestingOptionsSeparator = nestingOptionsSeparator || ",";
		this.maxReplaces = maxReplaces || 1e3;
		this.alwaysFormat = alwaysFormat !== void 0 ? alwaysFormat : false;
		this.resetRegExp();
	}
	reset() {
		if (this.options) this.init(this.options);
	}
	resetRegExp() {
		const getOrResetRegExp = (existingRegExp, pattern) => {
			if (existingRegExp?.source === pattern) {
				existingRegExp.lastIndex = 0;
				return existingRegExp;
			}
			return new RegExp(pattern, "g");
		};
		this.regexp = getOrResetRegExp(this.regexp, `${this.prefix}(.+?)${this.suffix}`);
		this.regexpUnescape = getOrResetRegExp(this.regexpUnescape, `${this.prefix}${this.unescapePrefix}(.+?)${this.unescapeSuffix}${this.suffix}`);
		this.nestingRegexp = getOrResetRegExp(this.nestingRegexp, `${this.nestingPrefix}((?:[^()"']|"[^"]*"|'[^']*'|\\((?:[^()"']|"[^"]*"|'[^']*')*\\))*?)${this.nestingSuffix}`);
	}
	interpolate(str, data, lng, options, escape) {
		let match;
		let value;
		let replaces;
		const original = str;
		const defaultData = this.options && this.options.interpolation && this.options.interpolation.defaultVariables || {};
		const handleFormat = (key) => {
			if (!key.includes(this.formatSeparator)) {
				const path = deepFindWithDefaults(data, defaultData, key, this.options.keySeparator, this.options.ignoreJSONStructure);
				return this.alwaysFormat ? this.format(path, void 0, lng, {
					...options,
					...data,
					interpolationkey: key
				}) : path;
			}
			const p = key.split(this.formatSeparator);
			const k = p.shift().trim();
			const f = p.join(this.formatSeparator).trim();
			return this.format(deepFindWithDefaults(data, defaultData, k, this.options.keySeparator, this.options.ignoreJSONStructure), f, lng, {
				...options,
				...data,
				interpolationkey: k
			});
		};
		this.resetRegExp();
		if (typeof str === "string" && /\$t\([^)]*\{[^}]*\{\{-/.test(str)) this.logger.warn("nesting options string contains a variable inserted unescaped with {{- }}: if its value is attacker-controlled it can inject additional nesting options (e.g. redirect lng/ns). Use {{var}} there, which is escaped for the options, or sanitise untrusted input before passing it to t().");
		const missingInterpolationHandler = options?.missingInterpolationHandler || this.options.missingInterpolationHandler;
		const skipOnVariables = options?.interpolation?.skipOnVariables !== void 0 ? options.interpolation.skipOnVariables : this.options.interpolation.skipOnVariables;
		if (isString$1(str) && !str.includes(this.prefixText)) return str;
		if (!escape) {
			escape = (val) => this.escapeValue ? this.escape(val) : val;
			if (isString$1(str) && str.includes(this.nestingPrefixText)) {
				const nestingRegexp = new RegExp(this.nestingRegexp);
				const optionsRegexp = new RegExp(`${regexEscape(this.nestingOptionsSeparator)}[ ]*{`);
				let out = "";
				let lastEnd = 0;
				let nesting;
				while (nesting = nestingRegexp.exec(str)) {
					const inner = nesting.index + this.nestingPrefixText.length;
					const opts = optionsRegexp.exec(nesting[1]);
					const start = opts ? inner + opts.index + opts[0].length - 1 : -1;
					const end = inner + nesting[1].lastIndexOf("}") + 1;
					if (start !== -1 && end > start && !str.startsWith(this.prefixText, start)) {
						out += this.interpolate(str.slice(lastEnd, start), data, lng, options, escape) + str.slice(start, end);
						lastEnd = end;
					}
				}
				if (lastEnd) return out + this.interpolate(str.slice(lastEnd), data, lng, options, escape);
			}
		}
		const todos = [{
			regex: this.regexpUnescape,
			safeValue: (val) => val
		}, {
			regex: this.regexp,
			safeValue: escape
		}];
		const unescapedValues = [];
		let shift = 0;
		todos.forEach((todo) => {
			replaces = 0;
			while (match = todo.regex.exec(str)) {
				const at = match.index - shift;
				const written = unescapedValues.find(([start, end]) => at >= start && at < end);
				if (written) {
					todo.regex.lastIndex = written[1] + shift;
					continue;
				}
				const matchedVar = match[1].trim();
				value = handleFormat(matchedVar);
				if (value === void 0) {
					if (typeof missingInterpolationHandler === "function") {
						const temp = missingInterpolationHandler(str, match, options);
						value = isString$1(temp) ? temp : "";
					} else if (options && Object.prototype.hasOwnProperty.call(options, matchedVar.split(this.formatSeparator)[0].trim())) value = "";
					else if (skipOnVariables) {
						if (this.logger.debug) this.logger.once(`${original}\u0000${match[0]}`, "warn", `missed to pass in variable ${matchedVar} for interpolating ${original}`);
						value = match[0];
						continue;
					} else {
						this.logger.warn(`missed to pass in variable ${matchedVar} for interpolating ${str}`);
						value = "";
					}
				} else if (!isString$1(value) && !this.useRawValueToEscape) value = makeString(value);
				const safeValue = makeString(todo.safeValue(value));
				str = str.slice(0, match.index) + safeValue + str.slice(match.index + match[0].length);
				if (skipOnVariables) {
					if (todo.regex === this.regexpUnescape) unescapedValues.push([match.index, match.index + safeValue.length]);
					else shift += safeValue.length - match[0].length;
					todo.regex.lastIndex += safeValue.length;
					todo.regex.lastIndex -= match[0].length;
				} else todo.regex.lastIndex = 0;
				replaces++;
				if (replaces >= this.maxReplaces) break;
			}
		});
		return str;
	}
	nest(str, fc, options = {}) {
		let match;
		let value;
		let clonedOptions;
		const handleHasOptions = (key, inheritedOptions) => {
			const sep = this.nestingOptionsSeparator;
			if (!key.includes(sep)) return key;
			const c = key.split(new RegExp(`${regexEscape(sep)}[ ]*{`));
			const template = `{${c[1]}`;
			key = c[0];
			let optionsString;
			const parse = (escape) => {
				optionsString = this.interpolate(template, inheritedOptions, options.lng, options, escape);
				const matchedSingleQuotes = optionsString.match(/'/g);
				const matchedDoubleQuotes = optionsString.match(/"/g);
				if ((matchedSingleQuotes?.length ?? 0) % 2 === 0 && !matchedDoubleQuotes || (matchedDoubleQuotes?.length ?? 0) % 2 !== 0) optionsString = optionsString.replace(/'/g, "\"");
				return JSON.parse(optionsString);
			};
			try {
				const parsed = parse(escapeNestingOptionsValue);
				const verbatim = this.escapeValue ? Object.keys(parsed).filter((k) => k.startsWith("defaultValue") || k === "joinArrays") : [];
				if (verbatim.length) {
					const escaped = parse((val) => escapeNestingOptionsValue(this.escape(val)));
					verbatim.forEach((k) => {
						parsed[k] = escaped[k];
					});
				}
				clonedOptions = inheritedOptions ? {
					...inheritedOptions,
					...parsed
				} : parsed;
			} catch (e) {
				this.logger.warn(`failed parsing options string in nesting for key ${key}`, e);
				return `${key}${sep}${optionsString}`;
			}
			if (clonedOptions.defaultValue && clonedOptions.defaultValue.includes(this.prefix)) delete clonedOptions.defaultValue;
			return key;
		};
		if (isString$1(str) && !str.includes(this.nestingPrefixText)) return str;
		const nestingRegexp = new RegExp(this.nestingRegexp);
		let out = "";
		let lastEnd = 0;
		while (match = nestingRegexp.exec(str)) {
			let formatters = [];
			clonedOptions = { ...options };
			clonedOptions = clonedOptions.replace && !isString$1(clonedOptions.replace) ? clonedOptions.replace : clonedOptions;
			clonedOptions.applyPostProcessor = false;
			delete clonedOptions.defaultValue;
			const keyEndIndex = /{.*}/s.test(match[1]) ? match[1].lastIndexOf("}") + 1 : match[1].indexOf(this.formatSeparator);
			if (keyEndIndex !== -1) {
				formatters = match[1].slice(keyEndIndex).split(this.formatSeparator).map((elem) => elem.trim()).filter(Boolean);
				match[1] = match[1].slice(0, keyEndIndex);
			}
			value = fc(handleHasOptions.call(this, match[1].trim(), clonedOptions), clonedOptions);
			if (value && match[0] === str && !isString$1(value)) return value;
			if (!isString$1(value)) value = makeString(value);
			if (!value) {
				this.logger.warn(`missed to resolve ${match[1]} for nesting ${str}`);
				value = "";
			}
			if (formatters.length) value = formatters.reduce((v, f) => this.format(v, f, options.lng, {
				...options,
				interpolationkey: match[1].trim()
			}), value.trim());
			out += str.slice(lastEnd, match.index) + makeString(value);
			lastEnd = nestingRegexp.lastIndex;
			this.regexp.lastIndex = 0;
		}
		return lastEnd ? out + str.slice(lastEnd) : str;
	}
};
var parseFormatStr = (formatStr) => {
	let formatName = formatStr.toLowerCase().trim();
	const formatOptions = {};
	if (formatStr.includes("(")) {
		const p = formatStr.split("(");
		formatName = p[0].toLowerCase().trim();
		const optStr = p[1].slice(0, -1);
		if (formatName === "currency" && !optStr.includes(":")) {
			if (!formatOptions.currency) formatOptions.currency = optStr.trim();
		} else if (formatName === "relativetime" && !optStr.includes(":")) {
			if (!formatOptions.range) formatOptions.range = optStr.trim();
		} else optStr.split(";").forEach((opt) => {
			if (opt) {
				const [key, ...rest] = opt.split(":");
				const val = rest.join(":").trim().replace(/^'+|'+$/g, "");
				const trimmedKey = key.trim();
				if (!formatOptions[trimmedKey]) formatOptions[trimmedKey] = val;
				if (val === "false") formatOptions[trimmedKey] = false;
				if (val === "true") formatOptions[trimmedKey] = true;
				if (!isNaN(val) && val.trim() !== "") formatOptions[trimmedKey] = parseFloat(val);
			}
		});
	}
	return {
		formatName,
		formatOptions
	};
};
var cachedFormattersLimit = 1e3;
var createCachedFormatter = (fn) => {
	const cache = /* @__PURE__ */ new Map();
	return (v, l, o) => {
		let optForCache = o;
		if (o && o.interpolationkey && o.formatParams && o.formatParams[o.interpolationkey] && o[o.interpolationkey]) optForCache = {
			...optForCache,
			[o.interpolationkey]: void 0
		};
		let key;
		try {
			key = l + JSON.stringify(optForCache);
		} catch (e) {
			return fn(getCleanedCode(l), o)(v);
		}
		let frm = cache.get(key);
		if (!frm) {
			frm = fn(getCleanedCode(l), o);
			if (cache.size >= cachedFormattersLimit) cache.delete(cache.keys().next().value);
			cache.set(key, frm);
		}
		return frm(v);
	};
};
var createNonCachedFormatter = (fn) => (v, l, o) => fn(getCleanedCode(l), o)(v);
var Formatter = class {
	constructor(options = {}) {
		this.logger = baseLogger.create("formatter");
		this.options = options;
		this.init(options);
	}
	init(services, options = { interpolation: {} }) {
		if (services?.logger?.create) this.logger = services.logger.create("formatter");
		this.formatSeparator = options.interpolation.formatSeparator || ",";
		const cf = options.cacheInBuiltFormats ? createCachedFormatter : createNonCachedFormatter;
		this.formats = {
			number: cf((lng, opt) => {
				const formatter = new Intl.NumberFormat(lng, { ...opt });
				return (val) => formatter.format(val);
			}),
			currency: cf((lng, opt) => {
				const formatter = new Intl.NumberFormat(lng, {
					...opt,
					style: "currency"
				});
				return (val) => formatter.format(val);
			}),
			datetime: cf((lng, opt) => {
				const formatter = new Intl.DateTimeFormat(lng, { ...opt });
				return (val) => formatter.format(val);
			}),
			relativetime: cf((lng, opt) => {
				const formatter = new Intl.RelativeTimeFormat(lng, { ...opt });
				return (val) => formatter.format(val, opt.range || "day");
			}),
			list: cf((lng, opt) => {
				const formatter = new Intl.ListFormat(lng, { ...opt });
				return (val) => formatter.format(val);
			})
		};
	}
	add(name, fc) {
		this.formats[name.toLowerCase().trim()] = fc;
	}
	addCached(name, fc) {
		this.formats[name.toLowerCase().trim()] = createCachedFormatter(fc);
	}
	format(value, format, lng, options = {}) {
		if (!format) return value;
		if (value == null) return value;
		const rawFormats = format.split(this.formatSeparator);
		const formats = [];
		for (let i = 0; i < rawFormats.length; i++) {
			let f = rawFormats[i];
			while (f.indexOf("(") > -1 && !f.includes(")") && i + 1 < rawFormats.length) f = `${f}${this.formatSeparator}${rawFormats[++i]}`;
			formats.push(f);
		}
		return formats.reduce((mem, f) => {
			const { formatName, formatOptions } = parseFormatStr(f);
			if (this.formats[formatName]) {
				let formatted = mem;
				try {
					const valOptions = options?.formatParams?.[options.interpolationkey] || {};
					const l = valOptions.locale || valOptions.lng || options.locale || options.lng || lng;
					formatted = this.formats[formatName](mem, l, {
						...formatOptions,
						...options,
						...valOptions
					});
				} catch (error) {
					this.logger.warn(error);
				}
				return formatted;
			} else this.logger.warn(`there was no format function for ${formatName}`);
			return mem;
		}, value);
	}
};
var maxFailedLoads = 1e3;
var removePending = (q, name) => {
	if (q.pending[name] !== void 0) {
		delete q.pending[name];
		q.pendingCount--;
	}
};
var Connector = class extends EventEmitter {
	constructor(backend, store, services, options = {}) {
		super();
		this.backend = backend;
		this.store = store;
		this.services = services;
		this.languageUtils = services.languageUtils;
		this.options = options;
		this.logger = (services.logger || baseLogger).create("backendConnector");
		this.waitingReads = [];
		this.maxParallelReads = options.maxParallelReads || 10;
		this.readingCalls = 0;
		this.maxRetries = options.maxRetries >= 0 ? options.maxRetries : 5;
		this.retryTimeout = options.retryTimeout >= 1 ? options.retryTimeout : 350;
		this.state = {};
		this.failed = /* @__PURE__ */ new Set();
		this.queue = [];
		this.backend?.init?.(services, options.backend, options);
		this.callbackApi = callbackApiOf(this.backend);
		if (this.backend && this.callbackApi === void 0 && (this.backend.read || this.backend.create)) this.logger.deprecate("backend: set callbackApi to declare the calling convention (true: read(language, namespace, callback) and create(languages, namespace, key, fallbackValue, callback, options); false: both return a promise or a value); guessing it from the number of parameters is deprecated");
	}
	queueLoad(languages, namespaces, options, callback) {
		const toLoad = {};
		const pending = {};
		const toLoadLanguages = {};
		const toLoadNamespaces = {};
		languages.forEach((lng) => {
			let hasAllNamespaces = true;
			namespaces.forEach((ns) => {
				const name = `${lng}|${ns}`;
				if (!options.reload && this.store.hasResourceBundle(lng, ns)) this.state[name] = 2;
				else if (!options.reload && this.state[name] < 0);
				else if (this.state[name] === 1) {
					if (pending[name] === void 0) pending[name] = true;
				} else {
					this.state[name] = 1;
					hasAllNamespaces = false;
					if (pending[name] === void 0) pending[name] = true;
					if (toLoad[name] === void 0) toLoad[name] = true;
					if (toLoadNamespaces[ns] === void 0) toLoadNamespaces[ns] = true;
				}
			});
			if (!hasAllNamespaces) toLoadLanguages[lng] = true;
		});
		if (Object.keys(toLoad).length || Object.keys(pending).length) this.queue.push({
			pending,
			pendingCount: Object.keys(pending).length,
			loaded: {},
			errors: [],
			callback
		});
		return {
			toLoad: Object.keys(toLoad),
			pending: Object.keys(pending),
			toLoadLanguages: Object.keys(toLoadLanguages),
			toLoadNamespaces: Object.keys(toLoadNamespaces)
		};
	}
	loaded(name, err, data) {
		const s = name.split("|");
		const lng = s[0];
		const ns = s[1];
		if (err) this.emit("failedLoading", lng, ns, err);
		if (!err && data) this.store.addResourceBundle(lng, ns, data, void 0, void 0, { skipCopy: true });
		this.state[name] = err ? -1 : 2;
		if (err && data) this.state[name] = 0;
		this.failed.delete(name);
		if (err) {
			this.failed.add(name);
			if (this.failed.size > maxFailedLoads) {
				const oldest = this.failed.values().next().value;
				this.failed.delete(oldest);
				if (this.state[oldest] < 1) delete this.state[oldest];
			}
		}
		const loaded = {};
		const thrown = [];
		this.queue.forEach((q) => {
			pushPath(q.loaded, [lng], ns);
			removePending(q, name);
			if (err) q.errors.push(err);
			if (q.pendingCount === 0 && !q.done) {
				Object.keys(q.loaded).forEach((l) => {
					if (!Object.prototype.hasOwnProperty.call(loaded, l)) loaded[l] = {};
					const loadedKeys = q.loaded[l];
					if (loadedKeys.length) loadedKeys.forEach((n) => {
						if (loaded[l][n] === void 0) loaded[l][n] = true;
					});
				});
				q.done = true;
				try {
					if (q.errors.length) q.callback(q.errors);
					else q.callback();
				} catch (e) {
					thrown.push(e);
				}
			}
		});
		this.queue = this.queue.filter((q) => !q.done);
		this.emit("loaded", loaded);
		if (thrown.length) throw thrown[0];
	}
	read(lng, ns, fcName, tried = 0, wait = this.retryTimeout, callback) {
		if (!lng.length) return callback(null, {});
		if (this.readingCalls >= this.maxParallelReads) {
			this.waitingReads.push({
				lng,
				ns,
				fcName,
				tried,
				wait,
				callback
			});
			return;
		}
		this.readingCalls++;
		const resolver = (err, data) => {
			this.readingCalls--;
			if (this.waitingReads.length > 0) {
				const next = this.waitingReads.shift();
				this.read(next.lng, next.ns, next.fcName, next.tried, next.wait, next.callback);
			}
			if (err && data && tried < this.maxRetries) {
				setTimeout(() => {
					this.read(lng, ns, fcName, tried + 1, wait * 2, callback);
				}, wait);
				return;
			}
			callback(err, data);
		};
		const fc = this.backend[fcName].bind(this.backend);
		if (this.callbackApi === false || this.callbackApi === void 0 && fc.length === 2) {
			let r;
			try {
				r = fc(lng, ns);
			} catch (err) {
				resolver(err);
				return;
			}
			if (r && typeof r.then === "function") r.then((data) => resolver(null, data), resolver);
			else resolver(null, r);
			return;
		}
		return fc(lng, ns, resolver);
	}
	prepareLoading(languages, namespaces, options = {}, callback) {
		if (!this.backend) {
			this.logger.warn("No backend was added via i18next.use. Will not load resources.");
			return callback && callback();
		}
		if (isString$1(languages)) languages = this.languageUtils.toResolveHierarchy(languages);
		if (isString$1(namespaces)) namespaces = [namespaces];
		const toLoad = this.queueLoad(languages, namespaces, options, callback);
		if (!toLoad.toLoad.length) {
			if (!toLoad.pending.length) callback();
			return null;
		}
		toLoad.toLoad.forEach((name) => {
			this.loadOne(name);
		});
	}
	load(languages, namespaces, callback) {
		this.prepareLoading(languages, namespaces, {}, callback);
	}
	reload(languages, namespaces, callback) {
		this.prepareLoading(languages, namespaces, { reload: true }, callback);
	}
	loadOne(name, prefix = "") {
		const s = name.split("|");
		const lng = s[0];
		const ns = s[1];
		this.read(lng, ns, "read", void 0, void 0, (err, data) => {
			if (err) this.logger.warn(`${prefix}loading namespace ${ns} for language ${lng} failed`, err);
			if (!err && data) this.logger.log(`${prefix}loaded namespace ${ns} for language ${lng}`, data);
			this.loaded(name, err, data);
		});
	}
	saveMissing(languages, namespace, key, fallbackValue, isUpdate, options = {}, clb = () => {}, hasLoadedNamespace = this.newestCloneHasLoadedNamespace || this.services?.utils?.hasLoadedNamespace) {
		if (hasLoadedNamespace && !hasLoadedNamespace(namespace)) {
			this.logger.warn(`did not save key "${key}" as the namespace "${namespace}" was not yet loaded`, "This means something IS WRONG in your setup. You access the t function before i18next.init / i18next.loadNamespace / i18next.changeLanguage was done. Wait for the callback or Promise to resolve before accessing it!!!");
			return;
		}
		if (key === void 0 || key === null || key === "") return;
		if (this.backend?.create) {
			const opts = {
				...options,
				isUpdate
			};
			const fc = this.backend.create.bind(this.backend);
			if (this.callbackApi === false || this.callbackApi === void 0 && fc.length < 6) try {
				let r;
				if (this.callbackApi === false || fc.length === 5) r = fc(languages, namespace, key, fallbackValue, opts);
				else r = fc(languages, namespace, key, fallbackValue);
				if (r && typeof r.then === "function") r.then((data) => clb(null, data)).catch(clb);
				else clb(null, r);
			} catch (err) {
				clb(err);
			}
			else fc(languages, namespace, key, fallbackValue, clb, opts);
		}
		if (!languages || !languages[0]) return;
		this.store.addResource(languages[0], namespace, key, fallbackValue);
	}
};
var get = () => ({
	debug: false,
	initAsync: true,
	ns: ["translation"],
	defaultNS: ["translation"],
	fallbackLng: false,
	fallbackNS: false,
	supportedLngs: false,
	nonExplicitSupportedLngs: false,
	load: "all",
	preload: false,
	keySeparator: ".",
	nsSeparator: ":",
	pluralSeparator: "_",
	contextSeparator: "_",
	enableSelector: false,
	partialBundledLanguages: false,
	saveMissing: false,
	updateMissing: false,
	saveMissingTo: "fallback",
	saveMissingPlurals: true,
	missingKeyHandler: false,
	missingInterpolationHandler: false,
	postProcess: false,
	postProcessPassResolved: false,
	returnNull: false,
	returnEmptyString: false,
	returnObjects: false,
	joinArrays: false,
	returnedObjectHandler: false,
	parseMissingKeyHandler: false,
	appendNamespaceToMissingKey: false,
	appendNamespaceToCIMode: false,
	overloadTranslationOptionHandler: (args) => {
		let ret = {};
		if (typeof args[1] === "object") ret = args[1];
		if (isString$1(args[1])) ret.defaultValue = args[1];
		if (isString$1(args[2])) ret.tDescription = args[2];
		if (typeof args[2] === "object" || typeof args[3] === "object") {
			const options = args[3] || args[2];
			Object.keys(options).forEach((key) => {
				ret[key] = options[key];
			});
		}
		return ret;
	},
	interpolation: {
		escapeValue: true,
		prefix: "{{",
		suffix: "}}",
		formatSeparator: ",",
		unescapePrefix: "-",
		nestingPrefix: "$t(",
		nestingSuffix: ")",
		nestingOptionsSeparator: ",",
		maxReplaces: 1e3,
		skipOnVariables: true
	},
	cacheInBuiltFormats: true
});
var transformOptions = (options) => {
	if (isString$1(options.ns)) options.ns = [options.ns];
	if (isString$1(options.fallbackLng)) options.fallbackLng = [options.fallbackLng];
	if (isString$1(options.fallbackNS)) options.fallbackNS = [options.fallbackNS];
	if (options.supportedLngs && !options.supportedLngs.includes("cimode")) options.supportedLngs = options.supportedLngs.concat(["cimode"]);
	return options;
};
var noop = () => {};
var withDefaults = (options) => {
	const defOpts = get();
	const merged = {
		...defOpts,
		...options
	};
	merged.interpolation = {
		...defOpts.interpolation,
		...options.interpolation
	};
	if (typeof merged.overloadTranslationOptionHandler !== "function") merged.overloadTranslationOptionHandler = defOpts.overloadTranslationOptionHandler;
	return merged;
};
var configuredLanguageCodes = (options) => {
	const codes = [].concat(options.supportedLngs || [], options.preload || []);
	codes.push(...Object.keys(options.resources || {}));
	const fallbackLng = options.fallbackLng;
	if (isString$1(fallbackLng) || Array.isArray(fallbackLng)) codes.push(...[].concat(fallbackLng));
	else if (fallbackLng && typeof fallbackLng === "object") Object.keys(fallbackLng).forEach((code) => {
		if (code !== "default") codes.push(code);
		codes.push(...[].concat(fallbackLng[code]));
	});
	return codes;
};
var isRefusedLanguageCode = (i18n, code) => {
	if (!isString$1(code) || isSafeLanguageCode(code) || i18n.configuredLngs?.has(code)) return false;
	i18n.logger.once(`lng:${code}`, "warn", `refused the language code '${code.slice(0, 64)}' from lng, changeLanguage(), the language detector or loadLanguages(): it is not configured and has other characters than letters, digits, '-', '_', '@' and '.' (or '..', or more than 128). List it in supportedLngs to use it`);
	return true;
};
var bindMemberFunctions = (inst) => {
	Object.getOwnPropertyNames(Object.getPrototypeOf(inst)).forEach((mem) => {
		if (typeof inst[mem] === "function") inst[mem] = inst[mem].bind(inst);
	});
};
var instance = class I18n extends EventEmitter {
	constructor(options = {}, callback) {
		super();
		this.userOptions = transformOptions(options);
		this.options = withDefaults(this.userOptions);
		this.services = { postProcessors: Object.create(null) };
		this.logger = new Logger(null, this.options);
		this.modules = { external: [] };
		bindMemberFunctions(this);
		if (callback && !this.isInitialized && !options.isClone) {
			if (!this.userOptions.initAsync) {
				this.init(options, callback);
				return this;
			}
			setTimeout(() => {
				this.init(options, callback);
			}, 0);
		}
	}
	init(options = {}, callback) {
		this.isInitializing = true;
		if (typeof options === "function") {
			callback = options;
			options = {};
		}
		if (options.defaultNS == null && options.ns) {
			if (isString$1(options.ns)) options.defaultNS = options.ns;
			else if (!options.ns.includes("translation")) options.defaultNS = options.ns[0];
		}
		transformOptions(options);
		const userOptions = {
			...this.userOptions,
			...options
		};
		this.options = withDefaults({
			...this.options,
			...options
		});
		if (userOptions.keySeparator !== void 0) this.options.userDefinedKeySeparator = userOptions.keySeparator;
		if (userOptions.nsSeparator !== void 0) this.options.userDefinedNsSeparator = userOptions.nsSeparator;
		if (!this.options.isClone) this.configuredLngs = /* @__PURE__ */ new Set([...this.configuredLngs || [], ...configuredLanguageCodes(userOptions)]);
		const createClassOnDemand = (ClassOrObject) => {
			if (!ClassOrObject) return null;
			if (typeof ClassOrObject === "function") return new ClassOrObject();
			return ClassOrObject;
		};
		if (!this.options.isClone) {
			this.logger.init(createClassOnDemand(this.modules.logger), this.options);
			const { logger } = this;
			this.pendingWarnings?.forEach((msg) => this.logger.warn(msg));
			this.pendingWarnings = void 0;
			let formatter;
			if (this.modules.formatter) formatter = this.modules.formatter;
			else formatter = Formatter;
			const lu = new LanguageUtil(this.options, logger);
			this.store = new ResourceStore(this.options.resources, this.options, logger);
			const s = this.services;
			s.logger = logger;
			s.resourceStore = this.store;
			s.languageUtils = lu;
			s.pluralResolver = new PluralResolver(lu, { prepend: this.options.pluralSeparator }, logger);
			if (formatter) {
				s.formatter = createClassOnDemand(formatter);
				if (s.formatter.init) s.formatter.init(s, this.options);
				this.options.interpolation.format = s.formatter.format.bind(s.formatter);
			}
			s.interpolator = new Interpolator(this.options, logger);
			s.utils = {
				hasLoadedNamespace: this.hasLoadedNamespace.bind(this),
				reloadResources: this.reloadResources.bind(this)
			};
			s.backendConnector = new Connector(createClassOnDemand(this.modules.backend), s.resourceStore, s, this.options);
			s.backendConnector.on("*", (event, ...args) => {
				this.emit(event, ...args);
			});
			if (this.modules.languageDetector) {
				s.languageDetector = createClassOnDemand(this.modules.languageDetector);
				if (s.languageDetector.init) s.languageDetector.init(s, this.options.detection, this.options);
				if (s.languageDetector.async && callbackApiOf(s.languageDetector) === void 0) this.logger.deprecate("languageDetector: set callbackApi to declare how the async detect() answers (true: detect(callback); false: detect() returns a promise); guessing it from the number of parameters is deprecated");
			}
			if (this.modules.i18nFormat) {
				s.i18nFormat = createClassOnDemand(this.modules.i18nFormat);
				if (s.i18nFormat.init) s.i18nFormat.init(this);
			}
			this.translator = new Translator(this.services, this.options);
			this.translator.on("*", (event, ...args) => {
				this.emit(event, ...args);
			});
			this.modules.external.forEach((m) => {
				if (m.init) m.init(this);
			});
		}
		this.format = this.options.interpolation.format;
		if (!callback) callback = noop;
		if (this.options.fallbackLng && !this.services.languageDetector && !this.options.lng) {
			const codes = this.services.languageUtils.getFallbackCodes(this.options.fallbackLng);
			if (codes.length > 0 && codes[0] !== "dev") this.options.lng = codes[0];
		}
		if (!this.services.languageDetector && !this.options.lng) this.logger.warn("init: no languageDetector is used and no lng is defined");
		[
			"getResource",
			"hasResourceBundle",
			"getResourceBundle",
			"getDataByLanguage"
		].forEach((fcName) => {
			this[fcName] = (...args) => this.store[fcName](...args);
		});
		[
			"addResource",
			"addResources",
			"addResourceBundle",
			"removeResourceBundle"
		].forEach((fcName) => {
			this[fcName] = (...args) => {
				this.store[fcName](...args);
				return this;
			};
		});
		const deferred = defer();
		const load = () => {
			const finish = (err, t) => {
				this.isInitializing = false;
				if (this.isInitialized && !this.initializedStoreOnce) this.logger.warn("init: i18next is already initialized. You should call init just once!");
				this.isInitialized = true;
				if (!this.options.isClone) this.logger.log("initialized", this.options);
				this.emit("initialized", this.options);
				deferred.resolve(t);
				callback(err, t);
			};
			if ((this.languages || this.isLanguageChangingTo) && !this.isInitialized) return finish(null, this.t.bind(this));
			this.changeLanguage(this.options.lng, finish);
		};
		if (this.options.resources || !this.options.initAsync) load();
		else setTimeout(load, 0);
		return deferred;
	}
	loadResources(language, callback = noop) {
		let usedCallback = callback;
		const usedLng = isString$1(language) ? language : this.language;
		if (typeof language === "function") usedCallback = language;
		if (!this.options.resources || this.options.partialBundledLanguages) {
			if (usedLng?.toLowerCase() === "cimode" && (!this.options.preload || this.options.preload.length === 0)) return usedCallback();
			const toLoad = [];
			const append = (lng) => {
				if (!lng) return;
				if (lng === "cimode") return;
				this.services.languageUtils.toResolveHierarchy(lng).forEach((l) => {
					if (l === "cimode") return;
					if (!toLoad.includes(l)) toLoad.push(l);
				});
			};
			if (!usedLng) this.services.languageUtils.getFallbackCodes(this.options.fallbackLng).forEach((l) => append(l));
			else append(usedLng);
			this.options.preload?.forEach?.((l) => append(l));
			this.services.backendConnector.load(toLoad, this.options.ns, (e) => {
				if (!e && !this.resolvedLanguage && this.language) this.setResolvedLanguage(this.language);
				usedCallback(e);
			});
		} else usedCallback(null);
	}
	reloadResources(lngs, ns, callback) {
		const deferred = defer();
		if (typeof lngs === "function") {
			callback = lngs;
			lngs = void 0;
		}
		if (typeof ns === "function") {
			callback = ns;
			ns = void 0;
		}
		if (!lngs) {
			const requested = Object.keys(this.services.backendConnector.state).map((name) => name.split("|")[0]);
			lngs = [.../* @__PURE__ */ new Set([...this.languages || [], ...requested])].filter((l) => l !== "cimode");
		}
		if (!ns) ns = this.options.ns;
		if (!callback) callback = noop;
		this.services.backendConnector.reload(lngs, ns, (err) => {
			deferred.resolve();
			callback(err);
		});
		return deferred;
	}
	use(module) {
		if (!module) throw new Error("You are passing an undefined module! Please check the object you are passing to i18next.use()");
		if (!module.type) throw new Error("You are passing a wrong module! Please check the object you are passing to i18next.use()");
		const setModule = (type) => {
			if (this.modules[type] && this.modules[type] !== module) {
				const msg = `use: this ${type} replaces the ${type} passed to an earlier use() call; only one ${type} is used per instance`;
				if (this.isInitializing || this.isInitialized) this.logger.warn(msg);
				else (this.pendingWarnings = this.pendingWarnings || []).push(msg);
			}
			this.modules[type] = module;
		};
		if (module.type === "backend") setModule("backend");
		if (module.type === "logger" || module.log && module.warn && module.error) this.modules.logger = module;
		if (module.type === "languageDetector") setModule("languageDetector");
		if (module.type === "i18nFormat") setModule("i18nFormat");
		if (module.type === "postProcessor") this.services.postProcessors[module.name] = module;
		if (module.type === "formatter") setModule("formatter");
		if (module.type === "3rdParty") this.modules.external.push(module);
		return this;
	}
	hydrate(resources, lng) {
		if (this.options.isClone) return this;
		if (!this.services.resourceStore) {
			this.logger.warn("hydrate: call init() first, the instance has no resource store yet");
			return this;
		}
		if (resources && !this.initializedStoreOnce) {
			this.services.resourceStore.data = resources;
			Object.values(resources).forEach((lngResources) => {
				Object.keys(lngResources).forEach((ns) => {
					if (!this.options.ns.includes(ns)) this.options.ns.push(ns);
				});
			});
			this.initializedStoreOnce = true;
			this.isInitialized = true;
		}
		if (lng && !this.initializedLanguageOnce) {
			this.changeLanguage(lng);
			this.initializedLanguageOnce = true;
		}
		return this;
	}
	setResolvedLanguage(l) {
		if (!l || !this.languages) return;
		if (["cimode", "dev"].includes(l)) return;
		for (let li = 0; li < this.languages.length; li++) {
			const lngInLngs = this.languages[li];
			if (["cimode", "dev"].includes(lngInLngs)) continue;
			if (this.store.hasLanguageSomeTranslations(lngInLngs)) {
				this.resolvedLanguage = lngInLngs;
				break;
			}
		}
		if (!this.resolvedLanguage && !this.languages.includes(l) && this.store.hasLanguageSomeTranslations(l)) {
			this.resolvedLanguage = l;
			this.languages.unshift(l);
		}
	}
	changeLanguage(lng, callback) {
		this.isLanguageChangingTo = lng;
		const deferred = defer();
		this.emit("languageChanging", lng);
		const setLngProps = (l) => {
			this.language = l;
			this.languages = this.services.languageUtils.toResolveHierarchy(l);
			this.resolvedLanguage = void 0;
			this.setResolvedLanguage(l);
		};
		const done = (err, l) => {
			if (l) {
				if (this.isLanguageChangingTo === lng) {
					setLngProps(l);
					this.translator.changeLanguage(l);
					this.isLanguageChangingTo = void 0;
					this.emit("languageChanged", l);
					this.logger.log("languageChanged", l);
				}
			} else this.isLanguageChangingTo = void 0;
			deferred.resolve((...args) => this.t(...args));
			if (callback) callback(err, (...args) => this.t(...args));
		};
		const setLng = (lngs) => {
			if (!lng && !lngs && this.services.languageDetector) lngs = [];
			const { supportedLngs } = this.options;
			if (lngs && !supportedLngs) {
				const accepted = [].concat(lngs).filter((c) => !isRefusedLanguageCode(this, c));
				if (accepted.length < [].concat(lngs).length) lngs = accepted;
			}
			const fl = isString$1(lngs) ? lngs : lngs && lngs[0];
			let l = this.store.hasLanguageSomeTranslations(fl) ? fl : this.services.languageUtils.getBestMatchFromCodes(isString$1(lngs) ? [lngs] : lngs);
			if (supportedLngs && isRefusedLanguageCode(this, l)) l = this.services.languageUtils.getBestMatchFromCodes([]);
			if (l) {
				if (!this.language) setLngProps(l);
				if (!this.translator.language) this.translator.changeLanguage(l);
				this.services.languageDetector?.cacheUserLanguage?.(l);
			}
			this.loadResources(l, (err) => {
				done(err, l);
			});
		};
		if (!lng && this.services.languageDetector && !this.services.languageDetector.async) setLng(this.services.languageDetector.detect());
		else if (!lng && this.services.languageDetector && this.services.languageDetector.async) {
			const callbackApi = callbackApiOf(this.services.languageDetector);
			if (callbackApi === false || callbackApi === void 0 && this.services.languageDetector.detect.length === 0) this.services.languageDetector.detect().then(setLng);
			else this.services.languageDetector.detect(setLng);
		} else setLng(lng);
		return deferred;
	}
	getFixedT(lng, ns, keyPrefix, fixedOpts) {
		const scopeNs = fixedOpts?.scopeNs;
		const fixedT = (key, opts, ...rest) => {
			let o;
			if (typeof opts !== "object") o = this.options.overloadTranslationOptionHandler([key, opts].concat(rest));
			else o = { ...opts };
			o.lng = o.lng || fixedT.lng;
			o.lngs = o.lngs || fixedT.lngs;
			const explicitCallNs = o.ns !== void 0 && o.ns !== null;
			o.ns = o.ns || fixedT.ns;
			if (o.keyPrefix !== "") o.keyPrefix = o.keyPrefix || keyPrefix || fixedT.keyPrefix;
			const selectorOpts = {
				...this.options,
				...o
			};
			if (Array.isArray(scopeNs) && !explicitCallNs) selectorOpts.ns = scopeNs;
			if (typeof o.keyPrefix === "function") o.keyPrefix = keysFromSelector(o.keyPrefix, selectorOpts);
			const keySeparator = this.options.keySeparator || ".";
			let resultKey;
			if (o.keyPrefix && Array.isArray(key)) resultKey = key.map((k) => {
				if (typeof k === "function") k = keysFromSelector(k, selectorOpts);
				return `${o.keyPrefix}${keySeparator}${k}`;
			});
			else {
				if (typeof key === "function") key = keysFromSelector(key, selectorOpts);
				resultKey = o.keyPrefix ? `${o.keyPrefix}${keySeparator}${key}` : key;
			}
			return this.t(resultKey, o);
		};
		if (isString$1(lng)) fixedT.lng = lng;
		else fixedT.lngs = lng;
		fixedT.ns = ns;
		fixedT.keyPrefix = keyPrefix;
		return fixedT;
	}
	t(...args) {
		if (!this.translator) {
			this.logger.warn("t: called before init(); returning an empty string");
			return "";
		}
		return this.translator.translate(...args);
	}
	exists(...args) {
		return this.translator?.exists(...args);
	}
	setDefaultNamespace(ns) {
		this.options.defaultNS = ns;
		if (this.translator?.options) this.translator.options.defaultNS = ns;
	}
	hasLoadedNamespace(ns, options = {}) {
		if (!this.isInitialized) {
			this.logger.warn("hasLoadedNamespace: i18next was not initialized", this.languages);
			return false;
		}
		if (!this.languages || !this.languages.length) {
			this.logger.warn("hasLoadedNamespace: i18n.languages were undefined or empty", this.languages);
			return false;
		}
		const lng = options.lng || this.resolvedLanguage || this.languages[0];
		const fallbackLng = this.options ? this.options.fallbackLng : false;
		const lastLng = this.languages[this.languages.length - 1];
		if (lng.toLowerCase() === "cimode") return true;
		const loadNotPending = (l, n) => {
			const loadState = this.services.backendConnector.state[`${l}|${n}`];
			return loadState === -1 || loadState === 0 || loadState === 2;
		};
		if (options.precheck) {
			const preResult = options.precheck(this, loadNotPending);
			if (preResult !== void 0) return preResult;
		}
		if (this.hasResourceBundle(lng, ns)) return true;
		if (!this.services.backendConnector.backend || this.options.resources && !this.options.partialBundledLanguages) return true;
		const { languageUtils } = this.services;
		const loadLng = !options.lng ? lng : languageUtils.isSupportedCode(lng) && languageUtils.toResolveHierarchy(lng, false)[0];
		if ((!loadLng || loadNotPending(loadLng, ns)) && (!fallbackLng || loadNotPending(lastLng, ns))) return true;
		return false;
	}
	loadNamespaces(ns, callback) {
		const deferred = defer();
		if (!this.options.ns || !this.services.backendConnector) {
			if (callback) callback();
			return Promise.resolve();
		}
		if (isString$1(ns)) ns = [ns];
		ns.forEach((n) => {
			if (!this.options.ns.includes(n)) this.options.ns.push(n);
		});
		this.loadResources((err) => {
			deferred.resolve();
			if (callback) callback(err);
		});
		return deferred;
	}
	loadLanguages(lngs, callback) {
		const deferred = defer();
		if (isString$1(lngs)) lngs = [lngs];
		const preloaded = this.options.preload || [];
		const newLngs = lngs.filter((lng) => !preloaded.includes(lng) && !isRefusedLanguageCode(this, lng) && this.services.languageUtils.isSupportedCode(lng));
		if (!newLngs.length) {
			if (callback) callback();
			return Promise.resolve();
		}
		this.options.preload = preloaded.concat(newLngs);
		this.loadResources((err) => {
			deferred.resolve();
			if (callback) callback(err);
		});
		return deferred;
	}
	dir(lng) {
		if (!lng) lng = this.resolvedLanguage || (this.languages?.length > 0 ? this.languages[0] : this.language);
		if (!lng) return "ltr";
		try {
			const l = new Intl.Locale(lng);
			if (l && l.getTextInfo) {
				const ti = l.getTextInfo();
				if (ti && ti.direction) return ti.direction;
			}
		} catch (e) {}
		const rtlLngs = [
			"ar",
			"shu",
			"sqr",
			"ssh",
			"xaa",
			"yhd",
			"yud",
			"aao",
			"abh",
			"abv",
			"acm",
			"acq",
			"acw",
			"acx",
			"acy",
			"adf",
			"ads",
			"aeb",
			"aec",
			"afb",
			"ajp",
			"apc",
			"apd",
			"arb",
			"arq",
			"ars",
			"ary",
			"arz",
			"auz",
			"avl",
			"ayh",
			"ayl",
			"ayn",
			"ayp",
			"bbz",
			"pga",
			"he",
			"iw",
			"ps",
			"pbt",
			"pbu",
			"pst",
			"prp",
			"prd",
			"ug",
			"ur",
			"ydd",
			"yds",
			"yih",
			"ji",
			"yi",
			"hbo",
			"men",
			"xmn",
			"fa",
			"jpr",
			"peo",
			"pes",
			"prs",
			"dv",
			"sam",
			"ckb"
		];
		const languageUtils = this.services?.languageUtils || new LanguageUtil(get());
		if (lng.toLowerCase().indexOf("-latn") > 1) return "ltr";
		return rtlLngs.includes(languageUtils.getLanguagePartFromCode(lng)?.toLowerCase()) || lng.toLowerCase().indexOf("-arab") > 1 ? "rtl" : "ltr";
	}
	static createInstance(options = {}, callback) {
		const instance = new I18n(options, callback);
		instance.createInstance = I18n.createInstance;
		return instance;
	}
	cloneInstance(options = {}, callback = noop) {
		const forkResourceStore = options.forkResourceStore;
		if (forkResourceStore) {
			options = { ...options };
			delete options.forkResourceStore;
		}
		const mergedOptions = {
			...this.options,
			preload: false,
			...options,
			isClone: true
		};
		const clone = new I18n(mergedOptions);
		clone.logger = options.debug !== void 0 || options.prefix !== void 0 ? this.logger.clone(options) : this.logger;
		["store", "language"].forEach((m) => {
			clone[m] = this[m];
		});
		clone.services = { ...this.services };
		clone.services.postProcessors = Object.create(this.services.postProcessors);
		clone.services.utils = {
			...clone.services.utils,
			hasLoadedNamespace: clone.hasLoadedNamespace.bind(clone),
			reloadResources: clone.reloadResources.bind(clone)
		};
		if (forkResourceStore) {
			const copyData = (obj) => {
				const copied = Array.isArray(obj) ? [...obj] : { ...obj };
				Object.keys(copied).forEach((k) => {
					if (copied[k] && typeof copied[k] === "object") copied[k] = copyData(copied[k]);
				});
				return copied;
			};
			clone.store = new ResourceStore(copyData(this.store.data), mergedOptions, this.logger);
			clone.services.resourceStore = clone.store;
		}
		if (options.interpolation) {
			const mergedInterpolation = {
				...get().interpolation,
				...this.options.interpolation,
				...options.interpolation
			};
			const mergedForInterpolator = {
				...mergedOptions,
				interpolation: mergedInterpolation
			};
			clone.services.interpolator = new Interpolator(mergedForInterpolator, this.logger);
		}
		clone.configuredLngs = /* @__PURE__ */ new Set([...this.configuredLngs || [], ...configuredLanguageCodes(options)]);
		clone.translator = new Translator(clone.services, mergedOptions);
		clone.translator.on("*", (event, ...args) => {
			clone.emit(event, ...args);
		});
		clone.init(mergedOptions, callback);
		clone.translator.options = mergedOptions;
		clone.translator.backendConnector.newestCloneHasLoadedNamespace = clone.hasLoadedNamespace.bind(clone);
		return clone;
	}
	toJSON() {
		return {
			options: this.options,
			store: this.store,
			language: this.language,
			languages: this.languages,
			resolvedLanguage: this.resolvedLanguage
		};
	}
}.createInstance();
instance.createInstance;
instance.dir;
instance.init;
instance.loadResources;
instance.reloadResources;
instance.use;
instance.changeLanguage;
instance.getFixedT;
instance.t;
instance.exists;
instance.setDefaultNamespace;
instance.hasLoadedNamespace;
instance.loadNamespaces;
instance.loadLanguages;
// node_modules/react-i18next/dist/es/utils.js
var warn = (i18n, code, msg, rest) => {
	const args = [msg, {
		code,
		...rest || {}
	}];
	if (i18n?.services?.logger?.forward) return i18n.services.logger.forward(args, "warn", "react-i18next::", true);
	if (isString(args[0])) args[0] = `react-i18next:: ${args[0]}`;
	if (i18n?.services?.logger?.warn) i18n.services.logger.warn(...args);
	else if (console?.warn) console.warn(...args);
};
var warnedFor = /* @__PURE__ */ new WeakMap();
var warnedWithoutInstance = /* @__PURE__ */ new Set();
var warnOnce = (i18n, code, msg, rest) => {
	if (isString(msg)) {
		let warned = warnedWithoutInstance;
		const owner = i18n?.services?.logger || i18n;
		if (isObject(owner)) {
			warned = warnedFor.get(owner);
			if (!warned) warnedFor.set(owner, warned = /* @__PURE__ */ new Set());
		}
		if (warned.has(msg)) return;
		warned.add(msg);
	}
	warn(i18n, code, msg, rest);
};
var inDevelopment = () => {
	try {
		return false;
	} catch (e) {
		return false;
	}
};
var loadedClb = (i18n, cb) => () => {
	if (i18n.isInitialized) cb();
	else i18n.once("initialized", () => cb());
};
var loadNamespaces = (i18n, ns, cb) => {
	i18n.loadNamespaces(ns, loadedClb(i18n, cb));
};
var loadLanguages = (i18n, lng, ns, cb) => {
	if (isString(ns)) ns = [ns];
	if (i18n.options.preload && i18n.options.preload.indexOf(lng) > -1) return loadNamespaces(i18n, ns, cb);
	ns.forEach((n) => {
		if (i18n.options.ns.indexOf(n) < 0) i18n.options.ns.push(n);
	});
	i18n.loadLanguages(lng, loadedClb(i18n, cb));
};
var hasLoadedNamespace = (ns, i18n, options = {}) => {
	if (!i18n.languages || !i18n.languages.length) {
		warnOnce(i18n, "NO_LANGUAGES", "i18n.languages were undefined or empty", { languages: i18n.languages });
		return true;
	}
	return i18n.hasLoadedNamespace(ns, {
		lng: options.lng,
		precheck: (i18nInstance, loadNotPending) => {
			if (options.bindI18n && options.bindI18n.indexOf("languageChanging") > -1 && i18nInstance.services.backendConnector.backend && i18nInstance.isLanguageChangingTo && !loadNotPending(i18nInstance.isLanguageChangingTo, ns)) return false;
		}
	});
};
var isString = (obj) => typeof obj === "string";
var isObject = (obj) => typeof obj === "object" && obj !== null;
// node_modules/react-i18next/dist/es/unescape.js
var matchHtmlEntity = /&(?:amp|#38|lt|#60|gt|#62|apos|#39|quot|#34|nbsp|#160|copy|#169|reg|#174|hellip|#8230|#x2F|#47);/g;
var htmlEntities = {
	"&amp;": "&",
	"&#38;": "&",
	"&lt;": "<",
	"&#60;": "<",
	"&gt;": ">",
	"&#62;": ">",
	"&apos;": "'",
	"&#39;": "'",
	"&quot;": "\"",
	"&#34;": "\"",
	"&nbsp;": "\xA0",
	"&#160;": "\xA0",
	"&copy;": "©",
	"&#169;": "©",
	"&reg;": "®",
	"&#174;": "®",
	"&hellip;": "…",
	"&#8230;": "…",
	"&#x2F;": "/",
	"&#47;": "/"
};
var unescapeHtmlEntity = (m) => htmlEntities[m];
var unescape = (text) => text.replace(matchHtmlEntity, unescapeHtmlEntity);
// node_modules/react-i18next/dist/es/defaults.js
var defaultOptions = {
	bindI18n: "languageChanged",
	bindI18nStore: "",
	transEmptyNodeValue: "",
	transSupportBasicHtmlNodes: true,
	transWrapTextNodes: "",
	transKeepBasicHtmlNodesFor: [
		"br",
		"strong",
		"i",
		"p"
	],
	useSuspense: true,
	unescape,
	transDefaultProps: void 0
};
var getDefaults = () => defaultOptions;
// node_modules/react-i18next/dist/es/i18nInstance.js
var i18nInstance;
var setI18n = (instance) => {
	i18nInstance = instance;
};
var getI18n = () => i18nInstance;
// node_modules/react-i18next/dist/es/initReactI18next.js
var initReactI18next = {
	type: "3rdParty",
	init(instance) {
		setI18n(instance);
	}
};
// node_modules/react-i18next/dist/es/context.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var I18nContext = (0, import_react.createContext)();
var ReportNamespaces = class {
	constructor() {
		this.usedNamespaces = {};
	}
	addUsedNamespaces(namespaces) {
		namespaces.forEach((ns) => {
			if (!this.usedNamespaces[ns]) this.usedNamespaces[ns] = true;
		});
	}
	getUsedNamespaces() {
		return Object.keys(this.usedNamespaces);
	}
};
// node_modules/react-i18next/dist/es/useTranslation.js
var notReadyT = (k, optsOrDefaultValue) => {
	if (isString(optsOrDefaultValue)) return optsOrDefaultValue;
	if (isObject(optsOrDefaultValue) && isString(optsOrDefaultValue.defaultValue)) return optsOrDefaultValue.defaultValue;
	if (typeof k === "function") return "";
	if (Array.isArray(k)) {
		const last = k[k.length - 1];
		return typeof last === "function" ? "" : last;
	}
	return k;
};
var languageKey = (inst) => `${inst.language}|${inst.resolvedLanguage}|${inst.languages?.join(",")}`;
var createI18nWrapper = (original) => new Proxy(original, { get: (target, prop) => prop === "__original" ? target : Reflect.get(target, prop) });
var notReadySnapshot = {
	t: notReadyT,
	ready: false
};
var dummySubscribe = () => () => {};
var subscribeToEvents = (i18n, { bindI18n, bindI18nStore }, callback) => {
	if (bindI18n) i18n.on(bindI18n, callback);
	if (bindI18nStore) i18n.store.on(bindI18nStore, callback);
	return () => {
		if (bindI18n) i18n.off(bindI18n, callback);
		if (bindI18nStore) i18n.store.off(bindI18nStore, callback);
	};
};
var eventCounts = /* @__PURE__ */ new WeakMap();
var countEvents = (emitter, events) => {
	if (!events) return 0;
	let counts = eventCounts.get(emitter);
	if (!counts) eventCounts.set(emitter, counts = /* @__PURE__ */ new Map());
	let sum = 0;
	events.split(" ").forEach((event) => {
		if (!counts.has(event)) {
			counts.set(event, 0);
			emitter.on(event, () => counts.set(event, counts.get(event) + 1));
		}
		sum += counts.get(event);
	});
	return sum;
};
var revision = (i18n, { bindI18n, bindI18nStore }) => countEvents(i18n, bindI18n) + countEvents(i18n.store, bindI18nStore);
var useTranslation = (ns, props = {}) => {
	const { i18n: i18nFromProps } = props;
	const { i18n: i18nFromContext, defaultNS: defaultNSFromContext } = (0, import_react.useContext)(I18nContext) || {};
	const i18n = i18nFromProps || i18nFromContext || getI18n();
	if (i18n && !i18n.reportNamespaces) i18n.reportNamespaces = new ReportNamespaces();
	if (!i18n) warnOnce(i18n, "NO_I18NEXT_INSTANCE", "useTranslation: You will need to pass in an i18next instance by using initReactI18next or by passing it via props or context. In monorepo setups, make sure there is only one instance of react-i18next.");
	const i18nOptions = (0, import_react.useMemo)(() => ({
		...getDefaults(),
		...i18n?.options?.react,
		...props
	}), [i18n, props]);
	const { useSuspense, keyPrefix, bindI18n, bindI18nStore } = i18nOptions;
	const nsOrContext = ns || defaultNSFromContext || i18n?.options?.defaultNS;
	const unstableNamespaces = isString(nsOrContext) ? [nsOrContext] : nsOrContext || ["translation"];
	const namespacesKey = JSON.stringify(unstableNamespaces);
	const namespaces = (0, import_react.useMemo)(() => unstableNamespaces, [namespacesKey]);
	i18n?.reportNamespaces?.addUsedNamespaces?.(namespaces);
	const subscribe = (0, import_react.useCallback)((callback) => i18n ? subscribeToEvents(i18n, {
		bindI18n,
		bindI18nStore
	}, callback) : dummySubscribe, [
		i18n,
		bindI18n,
		bindI18nStore
	]);
	const snapshotRef = (0, import_react.useRef)();
	const getSnapshot = (0, import_react.useCallback)(() => {
		if (!i18n) return notReadySnapshot;
		const calculatedReady = !!(i18n.isInitialized || i18n.initializedStoreOnce) && namespaces.every((n) => hasLoadedNamespace(n, i18n, i18nOptions));
		const currentLng = props.lng || i18n.language;
		const currentRevision = revision(i18n, i18nOptions);
		const keyPrefixKey = typeof keyPrefix === "function" ? keysFromSelector(keyPrefix, {
			...i18n.options,
			ns: namespaces
		}) : keyPrefix;
		const lastSnapshot = snapshotRef.current;
		if (lastSnapshot && lastSnapshot.i18n === i18n && lastSnapshot.ready === calculatedReady && lastSnapshot.lng === currentLng && lastSnapshot.namespaces === namespaces && lastSnapshot.keyPrefix === keyPrefixKey && lastSnapshot.revision === currentRevision) return lastSnapshot;
		const newSnapshot = {
			t: i18n.getFixedT(currentLng, i18nOptions.nsMode === "fallback" ? namespaces : namespaces[0], keyPrefix, { scopeNs: namespaces }),
			i18n,
			ready: calculatedReady,
			lng: currentLng,
			namespaces,
			keyPrefix: keyPrefixKey,
			revision: currentRevision
		};
		snapshotRef.current = newSnapshot;
		return newSnapshot;
	}, [
		i18n,
		namespaces,
		keyPrefix,
		i18nOptions,
		props.lng
	]);
	const [loadCount, setLoadCount] = (0, import_react.useState)(0);
	let { t, ready } = (0, import_react.useSyncExternalStore)(subscribe, getSnapshot, getSnapshot);
	let pendingTranslationLoad;
	if (i18n && useSuspense && !ready) {
		pendingTranslationLoad = new Promise((resolve) => {
			const onLoaded = () => resolve();
			if (props.lng) loadLanguages(i18n, props.lng, namespaces, onLoaded);
			else loadNamespaces(i18n, namespaces, onLoaded);
		});
		({t, ready} = getSnapshot());
	}
	(0, import_react.useEffect)(() => {
		if (i18n && !ready && !useSuspense) {
			const onLoaded = () => setLoadCount((c) => c + 1);
			if (props.lng) loadLanguages(i18n, props.lng, namespaces, onLoaded);
			else loadNamespaces(i18n, namespaces, onLoaded);
		}
	}, [
		i18n,
		props.lng,
		namespaces,
		ready,
		useSuspense,
		loadCount
	]);
	const finalI18n = i18n || {};
	const wrapperRef = (0, import_react.useRef)(null);
	const ret = (0, import_react.useMemo)(() => {
		const original = finalI18n;
		const lang = languageKey(original);
		if (wrapperRef.current?.original !== original || wrapperRef.current.lang !== lang) wrapperRef.current = {
			original,
			lang,
			wrapper: createI18nWrapper(original)
		};
		const i18nWrapper = wrapperRef.current.wrapper;
		const effectiveT = !ready && !useSuspense ? (...args) => {
			warnOnce(i18n, "USE_T_BEFORE_READY", "useTranslation: t was called before ready. When using useSuspense: false, make sure to check the ready flag before using t.");
			return t(...args);
		} : t;
		const arr = [
			effectiveT,
			i18nWrapper,
			ready
		];
		arr.t = effectiveT;
		arr.i18n = i18nWrapper;
		arr.ready = ready;
		return arr;
	}, [
		t,
		finalI18n,
		ready,
		finalI18n.resolvedLanguage,
		finalI18n.language,
		finalI18n.languages
	]);
	if (i18n && useSuspense && !ready) {
		if (inDevelopment()) warnOnce(i18n, "SUSPENDED_WHILE_LOADING", "useTranslation: suspended while translations are loading (useSuspense is true by default). Add a <Suspense> boundary above this component, or set react.useSuspense: false in the i18next init options. https://react.i18next.com/latest/usetranslation-hook");
		throw pendingTranslationLoad;
	}
	return ret;
};
// src/i18n/types.ts
var SUPPORTED_LOCALES = [
	"en-IN",
	"hi-IN",
	"te-IN"
];
var DEFAULT_LOCALE = "en-IN";
var LOCALE_STORAGE_KEY = "dd_preferred_locale";
var I18N_NAMESPACES = [
	"common",
	"auth",
	"nav",
	"pwa",
	"admin",
	"employee",
	"shop",
	"finance"
];
var LOCALE_DISPLAY_META = {
	"en-IN": {
		code: "en-IN",
		nativeLabel: "English",
		englishName: "English",
		shortBadge: "EN"
	},
	"hi-IN": {
		code: "hi-IN",
		nativeLabel: "हिन्दी",
		englishName: "Hindi",
		shortBadge: "हि"
	},
	"te-IN": {
		code: "te-IN",
		nativeLabel: "తెలుగు",
		englishName: "Telugu",
		shortBadge: "తె"
	}
};
// src/i18n/locales/en-IN/admin.ts
var adminEn = {
	dashboard: {
		title: "Platform Analytics & Monitoring",
		commandCenter: "Super Admin Command Center",
		generatedAt: "{{range}} · Generated {{time}}",
		defaultSubtitle: "Deterministic Asia/Kolkata platform metrics, SaaS revenue, storage & health telemetry.",
		refreshing: "Refreshing...",
		refreshAll: "Refresh All",
		onboardMilkShop: "Onboard Milk Shop",
		periodFilterAria: "Analytics period filter",
		periodMonthly: "Monthly",
		periodQuarterly: "Quarterly",
		periodAnnual: "Annual",
		selectMonthAria: "Select analytics month",
		selectQuarterAria: "Select quarter",
		selectYearAria: "Select year",
		quarters: {
			q1: "Q1 (Jan–Mar)",
			q2: "Q2 (Apr–Jun)",
			q3: "Q3 (Jul–Sep)",
			q4: "Q4 (Oct–Dec)"
		},
		tabsAria: "Dashboard sections",
		tabs: {
			ALL: "Full Overview",
			BUSINESS: "Business & Revenue",
			STORAGE: "Storage & Capacity",
			HEALTH: "Health & Telemetry"
		},
		loadingLabel: "Loading platform analytics and telemetry",
		loadError: "Unable to load platform analytics.",
		operationalAlertsTitle: "Operational Alerts ({{count}})",
		liveThresholdChecks: "Live threshold checks",
		metrics: {
			totalShops: "Total Shops",
			newInPeriod: "+{{count}} in period",
			activeShops: "Active Shops",
			suspendedAndInactive: "{{suspended}} suspended · {{inactive}} inactive",
			trialShops: "Trial Shops",
			conversionRate: "Conversion: {{rate}}",
			paidSubscriptions: "Paid Subscriptions",
			graceAndExpired: "{{grace}} grace · {{expired}} expired",
			activeCustomers: "Active Customers",
			pausedCustomers: "+{{count}} paused",
			deliveryStaff: "Delivery Staff",
			renewals14d: "{{count}} renewals ≤14d"
		},
		revenue: {
			sectionTitle: "Platform SaaS Subscription Revenue (Verified Only)",
			verifiedPeriod: "Verified Revenue (Selected Period)",
			verifiedPeriodNote: "{{count}} verified in period · All-time:",
			verifiedThisMonth: "Verified This Month (IST)",
			totalVerifiedPayments: "{{count}} total verified payments",
			pendingUtrTitle: "Pending UTR Verification (Uncollected)",
			awaitingApproval: "{{count}} awaiting approval →",
			projectedMrrArrTitle: "Projected MRR / ARR (Estimated)",
			perMonth: "/ mo",
			estArr: "Est. ARR:"
		},
		renewals: {
			title: "Upcoming Renewals (Next 14 Days)",
			viewAll: "View all",
			emptyTitle: "No renewals due in the next 14 days",
			emptyDescription: "Shops approaching the end of their free trial or billing period will appear here.",
			colShop: "Shop",
			colPlan: "Plan",
			colStatus: "Status",
			colDueDate: "Due Date",
			daysLeft: "{{days}}d left"
		},
		plansPanel: {
			title: "Configured Plans",
			configure: "Configure",
			activeLabel: "Active",
			disabledLabel: "Disabled",
			limitsLine: "Up to {{customers}} customers · {{employees}} employees",
			shopsCount: "{{count}} shops"
		}
	},
	charts: {
		trendAria: "Monthly Revenue and Registration Trends",
		trendTitle: "Monthly Verified Revenue & Shop Registrations",
		trendSubtitlePrefix: "Settled SaaS subscription payments (by verification date) and new shop signups in",
		legendVerifiedRevenue: "Verified Revenue",
		legendNewShops: "New Shops",
		noTrendBuckets: "No trend buckets available for this date range.",
		chartSvgAria: "Monthly verified SaaS revenue and shop registrations bar chart",
		colMonth: "Month (IST)",
		colVerifiedPayments: "Verified Payments",
		colCollectedRevenue: "Collected Revenue",
		colNewShops: "New Shops",
		planDistAria: "Plan Distribution and Revenue",
		planDistTitle: "Plan-Wise Shop Distribution & Revenue",
		planDistSubtitle: "Active shop mix across plans alongside collected SaaS revenue and projected MRR.",
		archivedTag: "(Archived)",
		shopSingular: "{{count}} shop",
		shopPlural: "{{count}} shops",
		paidLabel: "Paid",
		trialLabel: "Trial",
		periodRevLabel: "Period Rev",
		estMrrLabel: "Est. MRR"
	},
	monitoring: {
		storageAria: "MongoDB Storage and Capacity Monitoring",
		storageTitle: "Database Storage & Capacity Monitoring (Database-Only)",
		storageScopePrefix: "Strictly read-only measurements scoped exclusively to application database",
		scanCached: "Cached",
		scanLive: "Live",
		scanAt: "scan at",
		quotaConfigBtn: "Quota Config ({{mb}} MB)",
		refreshStorage: "Refresh Storage Stats",
		unavailableTitle: "Live MongoDB storage metrics unavailable",
		unavailableDefault: "Storage inspection commands did not return data on this connection.",
		unavailableExplicitNote: "Unavailable metrics are shown explicitly rather than zeroed.",
		alertLevels: {
			CRITICAL_90: "Critical (>90%)",
			WARNING_80: "High (>80%)",
			NOTICE_60: "Monitor (>60%)",
			NOMINAL: "Nominal",
			UNAVAILABLE: "Unavailable"
		},
		quotaUtilizationLabel: "Database-Only Quota Utilization (Logical dataSize + indexSize vs {{mb}} MB Threshold)",
		dbLogicalPlusIndex: "DB Logical + Index:",
		dbHeadroom: "DB Headroom:",
		thresholdsTitle60: "60% Notice Threshold",
		thresholdsTitle80: "80% Warning Threshold",
		thresholdsTitle90: "90% Critical Threshold",
		thresholdsAxis: "60% / 80% / 90% thresholds",
		atlasAccountingTitle: "Atlas M0 Accounting (DB-Only)",
		atlasAccountingSub: "Logical BSON (dataSize) + indexes",
		logicalBsonTitle: "Logical BSON Size (Measured)",
		logicalBsonSub: "Uncompressed BSON documents",
		totalIndexTitle: "Total Index Size (Measured)",
		collectionsDocsSub: "{{collections}} collections · {{docs}} docs",
		compressedDiskTitle: "Compressed Disk (WiredTiger)",
		diskPlusIndexes: "Disk + indexes:",
		growthTitle: "Growth & Upgrade Projection (Estimated)",
		methodologyLabel: "Methodology:",
		methodologyObserved: "Observed Footprint Run-Rate",
		methodologyBenchmark: "Workload Benchmark",
		estMonthlyGrowth: "Est. Monthly Growth",
		perMoSuffix: "/ mo",
		estMonthsRemaining: "Est. Months Remaining",
		monthsShortValue: "{{months}} mo",
		projectedQuotaDate: "Projected Quota Date",
		over20Years: "> 20 years",
		allCollectionsHeading: "All Measured Collections ({{count}})",
		topCollectionsHeading: "Top {{count}} Collections by Allocated Storage",
		showTop10: "Show Top 10",
		viewAllCollections: "View All {{count}} Collections",
		colCollection: "Collection",
		colDocs: "Docs",
		colAvgDoc: "Avg Doc",
		colLogicalBson: "Logical BSON",
		colCompressed: "Compressed",
		colIndexes: "Indexes",
		colDiskIndex: "Disk + Index",
		healthAria: "Application Health and Runtime Telemetry",
		healthTitle: "Application Health & Runtime Telemetry",
		versionLabel: "Version:",
		snapshotLabel: "Snapshot:",
		serviceReadiness: "Service Readiness",
		ready200: "Ready (200 OK)",
		degradedStatus: "Degraded ({{status}})",
		uptimeLabel: "Uptime:",
		mongoConnectivity: "MongoDB Connectivity",
		txEnabled: "Replica-set transactions enabled",
		txUnavailable: "Transactions unavailable",
		connectTimingMs: "{{ms}} ms connect",
		connectTimingNa: "connect timing n/a",
		apiLatencyTitle: "API Latency (Process-Local)",
		avgLatencyMs: "{{ms}} ms avg",
		noSamplesYet: "No samples yet",
		p95Label: "p95:",
		maxLabel: "max:",
		apiErrorRateTitle: "API Error Rate & Cold Start",
		recentColdStart: "Recent cold start (< 2 min)",
		workerWarm: "Worker warm (> 2 min uptime)",
		workerLifecycleNote: "Worker Lifecycle Note:",
		startedAtLabel: "Started at",
		indexFoundationTitle: "Index & Foundation Integrity:",
		failedReason: "Failed: {{reason}}",
		unknownError: "Unknown error",
		indexWarningsCount: "{{count}} index verification warning(s)",
		indexVerifiedOk: "Startup foundation & schema indexes verified.",
		recentErrorsTitle: "Recent Sanitized Server Errors (This Worker Session)",
		recordedCount: "{{count}} recorded",
		no5xxRecorded: "No 5xx internal server errors recorded by this worker instance since startup.",
		colTimeIst: "Time (IST)",
		colRoute: "Route",
		colCode: "Code",
		colSanitizedDetail: "Sanitized Detail"
	},
	shops: {
		pageTitle: "Milk Shops",
		searchPlaceholder: "Search shop name, code, owner, city...",
		searchAria: "Search milk shops",
		filterAll: "All",
		addShop: "Add Shop",
		loadingLabel: "Loading milk shops",
		loadError: "Unable to load shops.",
		emptyTitle: "No milk shops found",
		emptyFilteredDesc: "Try adjusting your search or status filter.",
		emptyDefaultDesc: "Onboard your first milk shop to provision the owner account and start their 2-month free trial.",
		onboardFirstShop: "Onboard First Shop",
		colShop: "Shop",
		colOwner: "Owner",
		colLocation: "Location",
		colShopStatus: "Shop Status",
		colSubscription: "Subscription",
		colPeriodEnd: "Trial / Period End",
		daysLeft: "{{days}}d left",
		pageSummary: "Page {{page}} of {{totalPages}} ({{total}} shops)",
		previous: "Previous",
		next: "Next"
	},
	createShopModal: {
		title: "Onboard New Milk Shop",
		subtitle: "Creates the shop, provisions the Shop Owner account, and starts a 2-calendar-month free trial on the selected plan.",
		requiredFieldsError: "Please complete all required shop and owner fields.",
		submitError: "Unable to onboard shop. Please check the form details.",
		shopNameLabel: "Shop Name *",
		shopNamePlaceholder: "Shree Ganesh Dairy",
		ownerNameLabel: "Owner Full Name *",
		ownerNamePlaceholder: "Ramesh Patel",
		ownerMobileLabel: "Owner Mobile *",
		ownerMobilePlaceholder: "9876543210",
		ownerEmailLabel: "Owner Email *",
		ownerEmailPlaceholder: "ramesh@ganeshdairy.in",
		addressLabel: "Shop Street Address *",
		addressPlaceholder: "Shop 4, Station Road, Near Dairy Circle",
		cityLabel: "City *",
		cityPlaceholder: "Pune",
		stateLabel: "State *",
		statePlaceholder: "Maharashtra",
		postalCodeLabel: "PIN Code *",
		postalCodePlaceholder: "411001",
		planLabel: "Subscription Plan (2-Month Free Trial) *",
		planLimitsLine: "{{customers}} customers · {{employees}} riders",
		loadingPlans: "Loading active plans...",
		defaultBasicNotice: "Default Basic plan will be assigned automatically.",
		planCardLimits: "{{customers}} cust · {{employees}} staff",
		perMo: "/mo",
		upiIdLabel: "Shop UPI ID (Optional)",
		upiIdPlaceholder: "ganeshdairy@upi",
		tempPasswordLabel: "Temporary Owner Password *",
		tempPasswordPlaceholder: "Min 8 chars, letters & numbers",
		tempPasswordHint: "Owner will be required to change this on first sign-in.",
		creatingShop: "Creating Shop...",
		createButton: "Create Shop & Start {{planName}} Trial",
		freePlanWord: "Free",
		postTrialQuoteHeading: "Post-Trial Monthly Subscription Preview",
		freeTrialQuoteNote: "Your first 2 calendar months remain completely free; the contracted monthly rate applies only after trial ends."
	},
	shopDetail: {
		fallbackTitle: "Shop Details",
		backToShops: "Back to Milk Shops",
		loadingLabel: "Loading shop details",
		loadError: "Unable to load shop details.",
		activatedOn: "Activated on {{date}}",
		activateShop: "Activate Shop",
		deactivateShop: "Deactivate Shop",
		suspendShop: "Suspend Shop",
		detailsUpdated: "Shop details updated.",
		detailsUpdateError: "Unable to update shop details.",
		statusUpdated: "Shop status updated to {{status}}.",
		statusUpdateError: "Unable to update shop status.",
		ownerResetSuccess: "Owner password reset. Owner will be forced to set a new password on next sign-in.",
		ownerResetError: "Unable to reset owner password.",
		subUpdated: "Shop subscription updated.",
		subUpdateError: "Unable to update subscription.",
		paymentApproved: "Payment verified and subscription activated.",
		paymentRejected: "Payment submission rejected.",
		paymentVerifyError: "Unable to verify payment.",
		editSectionTitle: "Edit Shop Information",
		shopNameLabel: "Shop Name",
		ownerNameLabel: "Owner Name",
		shopMobileLabel: "Shop Mobile",
		shopEmailLabel: "Shop Email",
		addressLabel: "Address",
		cityLabel: "City",
		stateLabel: "State",
		pinCodeLabel: "PIN Code",
		upiIdLabel: "UPI ID",
		saveChanges: "Save Changes",
		subSectionTitle: "Subscription & Trial",
		assignedPlanLabel: "Assigned Plan",
		customerUsageLabel: "Customer Usage / Limit",
		employeeUsageLabel: "Employee Usage / Limit",
		trialStartedLabel: "Trial Started",
		paidPeriodEndsLabel: "Paid Period Ends",
		trialExpiryLabel: "Trial Expiry",
		gracePeriodEndsLabel: "Grace Period Ends",
		selectPlanAria: "Select subscription plan",
		planOptionLabel: "{{name}} ({{price}}/mo · {{customers}} cust)",
		applyPlanBtn: "Apply Selected Plan",
		contractedPricingTitle: "Contracted Pricing Snapshot (v{{version}})",
		auditNotePlaceholder: "Optional audit note for manual change...",
		plusOneMonthTrial: "+1 Month Trial",
		activateOneMonthPaid: "Activate / Extend 1 Month Paid",
		ownerAccessTitle: "Shop Owner Access",
		setTempPasswordLabel: "Set Temporary Password",
		tempPasswordPlaceholder: "Min 8 chars, letters & numbers",
		resettingPassword: "Resetting...",
		resetOwnerPasswordBtn: "Reset Owner Password",
		subPaymentsTitle: "Subscription Payments",
		noSubPayments: "No subscription payments submitted yet.",
		billingMonthsShort: "({{months}} mo)",
		approveUtr: "Approve UTR",
		rejectBtn: "Reject",
		defaultRejectionReason: "UTR payment not matched in platform bank statement.",
		subHistoryTitle: "Subscription History",
		noSubHistory: "No subscription history yet.",
		auditActivityTitle: "Recent Audit Activity",
		noAuditLogs: "No audit logs yet."
	},
	plans: {
		pageTitle: "Subscription Plans",
		loadingLabel: "Loading subscription plans",
		loadError: "Unable to load plans.",
		futureOnlyNotice: "Updating a plan changes rates and limits for future subscriptions only. Existing paid subscription periods and negotiated shop snapshots remain preserved.",
		perMonth: "per month",
		displayNameLabel: "Display Name",
		descriptionLabel: "Plan Description",
		descriptionPlaceholder: "Short summary shown to shop owners",
		monthlyPriceLabel: "Monthly Price (INR)",
		maxCustomersLabel: "Max Customers",
		maxEmployeesLabel: "Max Employees",
		featuresLabel: "Included Features (one per line)",
		activeForNewLabel: "Plan active for new subscriptions",
		savePlan: "Save Plan",
		updatedSuccess: "Plan updated successfully.",
		updateError: "Unable to update plan.",
		validPriceError: "Enter a valid monthly price in INR.",
		validModulePriceError: "Enter a valid monthly INR price for {{module}}, or leave blank.",
		validBundleDiscountError: "Enter a valid bundle discount value.",
		percentDiscountMaxError: "Percentage bundle discount cannot exceed 100%.",
		validCustomerLimitError: "Customer limit must be at least 1.",
		validEmployeeLimitError: "Employee limit must be at least 1.",
		scheduledSuccess: "Pricing revision scheduled to take effect on {{date}}.",
		upcomingRevisionBanner: "Scheduled v{{version}} effective {{date}} (Base {{price}}/mo)",
		modulePricingTitle: "Module Monthly Pricing (INR)",
		modulePricingSubtitle: "Configure monthly add-on/module prices within this tier. Leave blank if unconfigured for self-serve.",
		unconfiguredPlaceholder: "Unconfigured",
		bundleDiscountsTitle: "Module Bundle Discounts",
		bundleDiscountsSubtitle: "Apply fixed INR or percentage discounts for specific module combinations.",
		addBundleRule: "Add Rule",
		discountFixedInr: "Fixed INR Off",
		discountPercent: "Percentage (%) Off",
		bundleLabelPlaceholder: "Optional label (e.g. Full Suite Bundle)",
		ruleActive: "Active",
		effectiveFromDateLabel: "Pricing Effective Date (Optional)",
		pricingChangeNoteLabel: "Pricing Revision Note (Optional)",
		pricingChangeNotePlaceholder: "Reason for price or bundle update...",
		hideComboMatrix: "Hide 7-Combination Pricing Matrix",
		showComboMatrix: "Preview All 7 Module Combinations",
		rateNotConfigured: "Not configured",
		bundleDiscountApplied: "Bundle Discount"
	},
	subscriptions: {
		pageTitle: "Subscriptions & Revenue",
		loadingLabel: "Loading subscriptions and payments",
		loadError: "Unable to load subscriptions.",
		verifiedTotalTitle: "Verified Collected Revenue (All-Time)",
		verifiedPaymentsCount: "{{count}} verified UPI payment(s)",
		verifiedMonthTitle: "Verified Revenue (This Month IST)",
		verifiedMonthSub: "Actual approved payments this calendar month",
		pendingUtrTitle: "Pending UPI Verifications",
		awaitingReview: "{{amount}} awaiting review",
		projectedMrrTitle: "Projected Active MRR (Estimate)",
		projectedMrrSub: "Estimated monthly run-rate from active paid plans (separate from collected revenue)",
		totalShopsLabel: "Total Shops",
		freeTrialLabel: "Free Trial",
		activePaidLabel: "Active Paid",
		gracePeriodLabel: "Grace Period",
		expiredLabel: "Expired",
		suspendedLabel: "Suspended",
		queueTitle: "UPI Subscription Payment Verification Queue",
		queueSubtitle: "Verify shop owner UTR references against bank receipts before activating or extending plans.",
		filterPending: "Pending",
		filterVerified: "Verified",
		filterRejected: "Rejected",
		filterAll: "All",
		noSubmissions: "No {{filter}} payment submissions found.",
		colShop: "Shop",
		colPlanType: "Plan & Type",
		colUtr: "UTR Reference",
		colAmount: "Amount",
		colStatus: "Status",
		colActions: "Actions",
		monthsShort: "{{months}} mo",
		notePrefix: "Note:",
		paidPrefix: "Paid:",
		approveBtn: "Approve UTR",
		rejectBtn: "Reject",
		rejectionPlaceholder: "Rejection reason...",
		confirmBtn: "Confirm",
		paymentApproved: "Payment verified and shop subscription activated.",
		paymentRejected: "Payment submission rejected.",
		paymentVerifyError: "Unable to process payment verification.",
		emptySubsTitle: "No shop subscriptions yet",
		emptySubsDesc: "Onboard a milk shop to automatically provision a 2-month Basic trial subscription.",
		onboardShopBtn: "Onboard Shop",
		allSubsTitle: "All Shop Subscriptions",
		colPlanSnapshot: "Plan Snapshot",
		colLimits: "Limits",
		colEffectiveStatus: "Effective Status",
		colExpiryRenewal: "Expiry / Renewal",
		limitsSummary: "{{cust}} cust · {{emp}} emp",
		daysRemaining: "{{days}}d remaining",
		graceLabel: "Grace:",
		legacyRateBadge: "Legacy Rate Preserved"
	},
	settings: {
		pageTitle: "Platform Settings",
		loadingLabel: "Loading platform settings",
		loadError: "Unable to load platform settings.",
		profileCardTitle: "Super Admin Profile & Language",
		profileCardSubtitle: "Your platform administrator account details and interface language preference.",
		profileNameLabel: "Name",
		profileMobileLabel: "Mobile",
		profileEmailLabel: "Email",
		profileRoleLabel: "Role",
		savedSuccess: "Platform settings saved successfully.",
		saveError: "Unable to update platform settings.",
		appNameLabel: "Application Name",
		trialMonthsLabel: "Free Trial Duration (Calendar Months)",
		graceDaysLabel: "Grace Period (Days)",
		storageQuotaLabel: "MongoDB Storage Quota Threshold (MB)",
		storageQuotaHint: "Defaults to 512 MB for MongoDB Atlas M0 free tier. Triggers capacity alerts at 60%, 80%, and 90%.",
		supportEmailLabel: "Support Email",
		supportMobileLabel: "Support Mobile",
		upiSectionTitle: "Platform Subscription UPI Collection",
		upiSectionDesc: "Configure the platform UPI ID where Milk Shop Owners pay subscription renewals. Separate from individual shop customer UPI settings.",
		enableManualUpiLabel: "Enable Manual UPI Subscription Payments",
		platformUpiIdLabel: "Platform UPI ID",
		platformPayeeLabel: "Platform Payee Name",
		paymentInstructionsLabel: "Payment Instructions for Shop Owners (Optional)",
		paymentInstructionsPlaceholder: "Mention your Shop Code in UPI remarks and submit your 12-digit UTR number.",
		defaultCurrencyLabel: "Default Currency",
		defaultTimezoneLabel: "Default Timezone",
		maintenanceModeLabel: "Maintenance Mode",
		saveSettingsBtn: "Save Settings"
	},
	modules: {
		sectionTitle: "Platform Business Modules",
		sectionHint: "Select active modules, schedule future activation dates, set expiry windows, or grant complimentary access. Only Super Admin can modify module entitlements.",
		legacyDefaultTag: "Legacy Default (Delivery Only)",
		createShopTitle: "Enabled Platform Modules *",
		createShopSubtitle: "Defaults to plan-included modules. Select at least one active module.",
		resetToPlanDefaults: "Reset to Plan Defaults",
		planModulesTitle: "Business Module Entitlements",
		planModulesSubtitle: "Configure which modules are included by default and selectable during onboarding for shops on this plan.",
		includedByDefaultLabel: "Included by Default",
		availableOnPlanLabel: "Available for Selection on Plan",
		atLeastOneRequired: "Select at least one business module (Home Delivery, Store Pickup, or Walk-in POS).",
		complimentaryReasonRequired: "Provide a reason for complimentary {{module}} access.",
		invalidDateRange: "{{module}} expiry date must be strictly after its effective start date.",
		revocationReasonRequired: "Provide an audit reason below before restricting or revoking active modules.",
		complimentaryTag: "Complimentary",
		upcomingShort: "Upcoming",
		sourceLabel: "Source: {{source}}",
		expiresLabel: "Expires {{date}}",
		upcomingScheduledNotice: "Scheduled activation on {{date}}",
		willRevokeNotice: "Disabling will revoke active access and preserve historical records.",
		effectiveFromLabel: "Effective From",
		expiresAtLabel: "Expires On (Optional)",
		grantComplimentaryLabel: "Grant as complimentary access",
		complimentaryAccessLabel: "Complimentary module access (reason required)",
		complimentaryReasonPlaceholder: "Reason for complimentary access (required)...",
		moduleReasonPlaceholder: "Optional note for this module entitlement...",
		optionalGrantNotePlaceholder: "Optional note for module grant...",
		auditReasonLabel: "Audit Reason for Module Update",
		auditReasonPlaceholder: "Reason for granting, scheduling, or restricting modules (required for revocations)...",
		checkingObligations: "Checking Obligations...",
		saveModulesBtn: "Save Module Entitlements",
		savedSuccess: "Shop module entitlements updated successfully.",
		saveError: "Unable to update shop module entitlements.",
		historyModulesLine: "Modules affected: {{modules}}",
		obligationsModalTitle: "Active Operational Obligations Detected",
		obligationsModalBody: "Restricting {{modules}} will block live operations for active records listed below. Existing invoices, dues, payments, ledger history, and employee database permissions remain preserved.",
		confirmRestrictionBtn: "Confirm & Apply Restriction",
		names: {
			DELIVERY: "Home Delivery",
			PICKUP: "Store Pickup",
			POS: "Walk-in POS"
		},
		shortNames: {
			DELIVERY: "Delivery",
			PICKUP: "Pickup",
			POS: "POS"
		},
		descriptions: {
			DELIVERY: "Doorstep routes, delivery riders, and recurring home milk schedules.",
			PICKUP: "Counter pickup queue, shop collection schedules, and hybrid orders.",
			POS: "Walk-in counter sales, standard-rate catalog, and receipt billing."
		},
		statuses: {
			ACTIVE: "Active",
			UPCOMING: "Upcoming",
			EXPIRED: "Expired",
			REVOKED: "Revoked",
			NOT_ENTITLED: "Not Entitled"
		},
		sources: {
			PLAN_INCLUDED: "Plan Included",
			PLATFORM_GRANTED: "Platform Granted",
			COMPLIMENTARY: "Complimentary",
			LEGACY_DEFAULT: "Legacy Default"
		}
	}
};
// src/i18n/locales/en-IN/auth.ts
var authEn = {
	login: {
		title: "Sign in to your account",
		subtitle: "Use your registered mobile number or email address.",
		identifierLabel: "Mobile Number or Email",
		identifierPlaceholder: "9876543210 or owner@dairy.in",
		passwordLabel: "Password",
		passwordPlaceholder: "Enter your password",
		showPassword: "Show password",
		hidePassword: "Hide password",
		submit: "Sign In",
		submitting: "Signing in...",
		provisionedNote: "Shop accounts are provisioned by your DailyDoodh platform administrator.",
		modeSelectorAria: "Select sign in type",
		staffTab: "Staff Login",
		customerTab: "Customer Login",
		customerTitle: "Customer Portal Sign In",
		customerSubtitle: "Sign in with your milk shop code, registered mobile number, and password.",
		shopCodeLabel: "Milk Shop Code",
		shopCodePlaceholder: "e.g. DD0001",
		mobileLabel: "Registered Mobile Number",
		mobilePlaceholder: "9876543210",
		customerProvisionedNote: "Customer portal logins are activated by your milk shop owner.",
		customerPortalDisabledTitle: "Customer login is not enabled yet",
		customerPortalDisabledBody: "Ask your milk shop owner when customer portal access is available.",
		errors: {
			identifierRequired: "Please enter your registered mobile number or email.",
			shopCodeRequired: "Please enter your milk shop code.",
			mobileRequired: "Please enter your registered mobile number.",
			passwordRequired: "Please enter your password.",
			signInFailed: "Unable to sign in right now. Please try again.",
			cookieIframeHint: "Embedded preview iframes can block cross-site cookies depending on browser privacy settings. Open the app in a standalone tab for first-party cookie login.",
			cookieBrowserHint: "Please ensure cookies are allowed for this site and try again.",
			openStandaloneTab: "Open Standalone Tab",
			platformAdminWebOnly: "Platform Admin access is only available on the web portal."
		},
		dbPendingTitle: "Database connection pending",
		dbUnconfigured: "MONGODB_URI is not set yet. Configure MongoDB Atlas in server environment variables and run the Super Admin initialization script.",
		dbUnreachable: "Unable to reach MongoDB right now. Verify MONGODB_URI and Atlas network access.",
		serverWakingTitle: "Server is starting up",
		serverWakingDescription: "Connection timed out or the server is waking up. Please wait a moment and retry."
	},
	forcePassword: {
		title: "Set your new password",
		subtitleWithName: "Welcome, {{name}}. Please change your temporary password before continuing.",
		subtitleGeneric: "Welcome. Please change your temporary password before continuing.",
		currentLabel: "Temporary / Current Password",
		newLabel: "New Password",
		newPlaceholder: "Min 8 characters, letters & numbers",
		confirmLabel: "Confirm New Password",
		showPasswords: "Show passwords",
		hidePasswords: "Hide passwords",
		submit: "Save Password & Continue",
		submitting: "Updating Password...",
		signOutInstead: "Sign out instead",
		errors: {
			bothRequired: "Both current and new passwords are required.",
			minLength: "New password must be at least 8 characters long.",
			letterAndNumber: "New password must include at least one letter and one number.",
			mismatch: "New password and confirmation do not match.",
			updateFailed: "Unable to update password. Please try again."
		}
	},
	changePasswordModal: {
		title: "Change Password",
		currentLabel: "Current Password",
		newLabel: "New Password",
		newPlaceholder: "Min 8 chars, letters & numbers",
		confirmLabel: "Confirm New Password",
		submit: "Update Password",
		saving: "Saving...",
		errors: {
			allRequired: "Please complete all password fields.",
			mismatch: "New password and confirmation do not match.",
			updateFailed: "Unable to update password."
		}
	},
	shell: {
		collapseSidebar: "Collapse sidebar",
		expandSidebar: "Expand sidebar",
		changePassword: "Change Password",
		signOut: "Sign Out",
		shopSettings: "Shop Settings",
		primaryNavigation: "Primary Navigation",
		mobileNavigation: "Mobile Navigation"
	},
	customerPortal: {
		loading: "Loading your account...",
		loadError: "Unable to load your profile right now.",
		welcomeTitle: "Welcome, {{name}}",
		welcomeSubtitle: "Connected with {{shopName}}.",
		readOnlyShopNotice: "Your milk shop subscription is currently in read-only mode. You can view your historical milk records and shop details.",
		preferredShiftLabel: "Delivery shift:",
		shifts: {
			MORNING: "Morning",
			EVENING: "Evening",
			BOTH: "Morning & Evening"
		},
		fulfilment: {
			HOME_DELIVERY: "Delivery",
			STORE_PICKUP: "Pickup",
			HYBRID: "Hybrid"
		},
		statuses: {
			DELIVERED: "Delivered",
			COLLECTED: "Collected",
			PARTIALLY_FULFILLED: "Partial",
			PENDING: "Pending",
			SCHEDULED: "Scheduled",
			PLANNED_EXTRA: "Extra Planned",
			SKIPPED: "Skipped",
			CANCELLED: "Cancelled",
			VACATION: "Vacation",
			HOLIDAY: "Shop Holiday",
			UNSCHEDULED: "No Milk"
		},
		viewProfileAction: "View Profile & Settings",
		quickAccessTitle: "Quick Access",
		contactShopShort: "Contact",
		todayMilkTitle: "Today's Milk",
		noMilkToday: "No milk is scheduled or recorded for today.",
		recordKindActual: "Recorded",
		recordKindProjected: "Scheduled",
		scheduledQtyLabel: "Scheduled",
		actualQtyLabel: "Actual",
		extraQtyLabel: "Extra",
		actualChargeLabel: "Actual Charge",
		estimatedChargeLabel: "Est. Charge",
		ratePending: "Rate pending",
		nextMilkTitle: "Next Scheduled Milk",
		openCalendarAction: "View Calendar",
		noNextOccurrence: "No upcoming scheduled milk occurrence found.",
		thisMonthTitle: "This Month So Far",
		monthChargesLabel: "Milk Charges (Provisional)",
		provisionalChargesNote: "Current month milk charges reflect recorded deliveries and pickups so far. They are provisional and separate from final monthly invoices or outstanding dues.",
		missingRatesNote: "Some items do not have an active rate yet and are excluded from the rupee total.",
		fulfilledByProductTitle: "Fulfilled Quantities by Product",
		noFulfilledThisMonth: "No deliveries or pickups recorded yet this month.",
		fulfilledEntriesCount: "{{count}} recorded entries",
		activeSubscriptionsTitle: "Active Subscriptions",
		viewAllMilkAction: "See All",
		noActiveSubscriptions: "You do not have any active milk subscriptions right now.",
		moreSubscriptionsLink: "View {{count}} more subscriptions in My Milk",
		shopContactTitle: "Milk Shop Contact Details",
		shopHours: "Open {{open}} – {{close}}",
		comingSoonNote: "Daily milk schedules, calendar views, and bills will be available in upcoming updates.",
		linkedShopTitle: "Linked Milk Shop",
		preferencesTitle: "Preferences & Security",
		fields: {
			mobile: "Registered Mobile",
			email: "Email",
			preferredShift: "Preferred Shift",
			customerSince: "Customer Since",
			address: "Delivery Address",
			lastLogin: "Last Sign In"
		},
		myMilk: {
			loading: "Loading your milk subscriptions...",
			title: "My Milk Subscriptions",
			subtitle: "Read-only view of your milk schedule with {{shopName}}.",
			readOnlyNote: "Changes you request stay pending until your milk shop reviews and approves them. Your confirmed schedule does not change automatically.",
			activeHeading: "Active ({{count}})",
			otherHeading: "Paused or Stopped ({{count}})",
			quantityLabel: "Quantity",
			priceLabel: "Effective Rate",
			shiftLabel: "Shift",
			fulfilmentLabel: "Fulfilment",
			frequencyLabel: "Frequency",
			effectiveFromLabel: "Effective From",
			effectiveUntilLabel: "Until"
		},
		calendar: {
			loading: "Loading milk calendar...",
			prevMonth: "Previous month",
			nextMonth: "Next month",
			jumpToToday: "Jump to current month",
			legendHint: "Solid cards show actual recorded milk. Dashed cards show projected upcoming schedules.",
			mixedDayHint: "Showing both recorded entries and projected schedule.",
			actualDayHint: "Actual recorded fulfilment for this date.",
			projectedDayHint: "Projected schedule (not yet recorded).",
			unscheduledDayHint: "No milk scheduled on this date.",
			noEntriesForDate: "No milk entries scheduled or recorded for this date.",
			monthSummaryTitle: "Monthly Milk Summary",
			actualMonthCharges: "Recorded Milk Charges (Provisional)",
			projectedRemainingCharges: "Projected Upcoming Estimate"
		},
		requests: {
			manageMilkTitle: "Manage My Milk",
			modalTitle: "Request Milk Change",
			submittedTitle: "Request Submitted",
			submittedBody: "Your request has been sent to your milk shop for review.",
			stepIndicator: "Step {{step}} of {{total}}",
			pendingApprovalNotice: "Requests stay pending until your milk shop approves them. Confirmed deliveries, invoices, and dues are not changed automatically.",
			autoAppliedBody: "Your request matched your shop policy before the shift cutoff and has been applied.",
			autoAppliedNotice: "Your milk schedule and calendar have been updated automatically.",
			previewAutoApproveNote: "Eligible for automatic approval before the shift cutoff.",
			previewAfterCutoffNote: "Shift cutoff has passed. This request will be sent to your milk shop for manual review.",
			rejectionReasonLabel: "Reason",
			pendingReviewHint: "Pending review by your milk shop due to a schedule conflict.",
			badges: {
				autoApproved: "Auto-approved",
				ownerApproved: "Approved by shop",
				afterCutoff: "After cutoff"
			},
			requestsDisabledNotice: "New milk requests are currently unavailable while your milk shop or account is read-only or inactive.",
			pendingCountBadge: "{{count}} pending",
			pendingForDateNotice: "{{count}} pending request(s) for this date (not yet applied).",
			viewRequestsLink: "View My Requests",
			chooseActionLabel: "What would you like to request?",
			dateLabel: "Date",
			startDateLabel: "Start Date",
			endDateLabel: "End Date",
			resumeDateLabel: "Resume Date",
			nextStep: "Continue",
			backStep: "Back",
			reviewRequest: "Review Request",
			calculatingPreview: "Checking...",
			confirmSubmit: "Submit Request",
			submitting: "Submitting...",
			selectSubscriptionLabel: "Select Milk Subscription",
			selectProductLabel: "Select Product",
			extraFromSub: "Same as subscription",
			extraAnyProduct: "Other product",
			shiftLabel: "Shift",
			extraQtyLabel: "Extra Quantity",
			newQtyLabel: "Requested Quantity",
			stepHint: "Min {{min}} · Step {{step}}",
			decreaseQty: "Decrease quantity",
			increaseQty: "Increase quantity",
			currentQtyHint: "Current: {{qty}}",
			selectVacationLabel: "Select Scheduled Vacation",
			resumeRangeHint: "Choose a date between {{start}} and {{end}}.",
			statusLabel: "Status",
			intervalDaysLabel: "Repeat every (days)",
			reasonLabel: "Note for milk shop (optional)",
			reasonPlaceholder: "e.g. Guests visiting tomorrow morning",
			reviewTypeLabel: "Request Type",
			reviewProductLabel: "Product",
			reviewDatesLabel: "Date(s)",
			reviewCurrentQtyLabel: "Current",
			reviewRequestedQtyLabel: "Requested",
			reviewExtraQtyLabel: "Extra",
			estimatedPriceImpactLabel: "Est. Price Impact",
			estimateDisclaimer: "Estimated amount uses current applicable rates and is for reference only. Final billing depends on approved and delivered quantities.",
			myRequestsTitle: "My Requests",
			myRequestsSubtitle: "Track requests you sent to your milk shop. Pending items are separate from confirmed schedules.",
			filterLabel: "Filter requests by status",
			loadingList: "Loading your requests...",
			noRequestsFound: "No requests found for the selected filter.",
			cancelRequestBtn: "Cancel Request",
			cancelConfirmText: "Cancel this pending request?",
			confirmCancelBtn: "Yes, Cancel",
			actions: {
				skip: "Skip Milk",
				changeQty: "Change Qty",
				extraMilk: "Extra Milk",
				vacation: "Vacation",
				resumeVacation: "Resume Early",
				requestChange: "Request Change"
			},
			types: {
				SKIP_DELIVERY: "Skip Milk",
				QUANTITY_OVERRIDE: "Change Quantity",
				EXTRA_MILK: "Extra Milk",
				VACATION: "Vacation",
				VACATION_RESUME: "Resume Vacation",
				SUBSCRIPTION_CHANGE: "Subscription Change"
			},
			statusLabels: {
				ALL: "All",
				PENDING: "Pending",
				APPROVED: "Approved",
				APPLIED: "Applied",
				REJECTED: "Rejected",
				CANCELLED: "Cancelled"
			},
			errors: {
				previewFailed: "Unable to validate this request right now.",
				submitFailed: "Unable to submit this request right now.",
				cancelFailed: "Unable to cancel this request right now."
			}
		},
		customerBills: {
			loading: "Loading your bills and payments...",
			loadingInvoices: "Loading invoices...",
			loadingPayments: "Loading payments...",
			loadingRefunds: "Loading refunds...",
			loadingStatement: "Loading account statement...",
			readOnlyShopNotice: "Your milk shop subscription is currently expired. You can still view and download your past bills, receipts, and statements.",
			outstandingDueTitle: "Total Outstanding Due",
			outstandingDueHint: "Unpaid balance across issued invoices and account dues.",
			allSettledHint: "All issued invoices are settled.",
			advanceBalanceTitle: "Available Advance Balance",
			advanceBalanceHint: "Unapplied credit available to adjust against future bills.",
			provisionalMonthTitle: "Current Month Milk Charges",
			provisionalMonthHint: "Provisional delivered charges — not a final invoice or due until billed.",
			viewHome: "View Home",
			latestInvoiceTitle: "Latest Issued Invoice",
			invoiceTotalLabel: "Invoice Total",
			paidAdjustedLabel: "Paid / Adjusted",
			remainingPayableLabel: "Remaining Payable",
			previousDuesSnapshotLabel: "Previous Dues (at issue)",
			voidedNotice: "This invoice was voided and does not contribute to your outstanding balance.",
			viewDetails: "View Details",
			viewPdf: "View PDF",
			downloadPdf: "Download PDF",
			sharePdf: "Share",
			viewReceipt: "View Receipt",
			viewStatementPdf: "View Statement PDF",
			issuedOn: "Issued",
			dueOn: "Due",
			upiTitle: "Pay via UPI",
			upiSubtitle: "Scan the QR or open your UPI app. Enter the amount you wish to pay.",
			upiQrAlt: "Milk shop UPI QR code",
			payeeNameLabel: "Shop Payment Name",
			upiIdLabel: "UPI ID",
			copyUpiId: "Copy UPI ID",
			copied: "Copied",
			openUpiApp: "Open UPI App",
			upiConfirmNotice: "Payment is confirmed only after your milk shop verifies receipt and records it in your account.",
			sectionsAria: "Billing sections",
			tabs: {
				invoices: "Invoices",
				payments: "Payments",
				refunds: "Refunds",
				statement: "Statement"
			},
			invoiceStatus: {
				UNPAID: "Unpaid",
				PARTIALLY_PAID: "Partially Paid",
				PAID: "Paid",
				VOIDED: "Voided"
			},
			paymentStatus: {
				POSTED: "Posted",
				REVERSED: "Reversed"
			},
			methods: {
				CASH: "Cash",
				UPI: "UPI",
				BANK_TRANSFER: "Bank Transfer",
				CHEQUE: "Cheque",
				OTHER: "Other"
			},
			paymentsPendingNote: "Only payments verified and posted by your milk shop appear here. Reversed payments are marked clearly. Unverified transfers or uncleared cheques are not included until posted.",
			reversalReasonLabel: "Reversal reason:",
			noInvoices: "No monthly invoices have been issued yet.",
			noPayments: "No payment records found yet.",
			noRefunds: "No refund records found.",
			noStatementTransactions: "No account entries in the selected date range.",
			fromDateLabel: "From Date",
			toDateLabel: "To Date",
			applyRange: "Show Statement",
			openingBalanceLabel: "Opening Balance",
			periodBilledLabel: "Billed",
			periodPaymentsLabel: "Payments",
			closingBalanceLabel: "Closing Balance",
			colDate: "Date",
			colDescription: "Description",
			colDebit: "Debit",
			colCredit: "Credit",
			colBalance: "Balance",
			invoiceDetailTitle: "Invoice Details",
			lineItemsHeading: "Items & Charges",
			paymentsAppliedHeading: "Payments & Credits Applied",
			errors: {
				loadFailed: "Unable to load your billing details right now.",
				pdfFailed: "Unable to open this PDF document right now."
			}
		}
	}
};
// src/i18n/locales/en-IN/common.ts
var commonEn = {
	appName: "DailyDoodh",
	language: {
		label: "Language",
		helper: "Applies immediately across menus, screens, and alerts without signing out.",
		saving: "Saving preference...",
		saved: "Language preference updated.",
		saveError: "Switched language locally, but could not sync preference to your profile."
	},
	roles: {
		SUPER_ADMIN: "Platform Admin",
		SHOP_OWNER: "Shop Owner",
		DELIVERY_EMPLOYEE: "Delivery Team"
	},
	status: {
		ACTIVE: "Active",
		TRIAL: "Free Trial",
		GRACE_PERIOD: "Grace Period",
		EXPIRED: "Expired",
		SUSPENDED: "Suspended",
		INACTIVE: "Inactive",
		READ_ONLY: "Read-Only",
		PAUSED: "Paused",
		STOPPED: "Stopped",
		PENDING: "Pending",
		PARTIALLY_COMPLETED: "Partial",
		DELIVERED: "Delivered",
		NOT_DELIVERED: "Not Delivered",
		CANCELLED: "Cancelled",
		COMPLETED_WITH_EXCEPTIONS: "With Exceptions",
		RESOLVED: "Rate OK",
		RATE_UNAVAILABLE: "Rate Unavailable",
		UPCOMING: "Upcoming",
		IN_EFFECT: "In Effect",
		COMPLETED: "Completed",
		SCHEDULED: "Scheduled",
		PENDING_VERIFICATION: "Pending Verification",
		VERIFIED: "Verified",
		REJECTED: "Rejected"
	},
	actions: {
		save: "Save",
		saving: "Saving...",
		cancel: "Cancel",
		close: "Close",
		retry: "Retry",
		reload: "Reload",
		tryAgain: "Try Again",
		loading: "Loading...",
		search: "Search",
		clear: "Clear",
		clearSearch: "Clear search",
		apply: "Apply",
		reset: "Reset",
		delete: "Delete",
		edit: "Edit",
		add: "Add",
		create: "Create",
		update: "Update",
		submit: "Submit",
		submitting: "Submitting...",
		confirm: "Confirm",
		back: "Back",
		next: "Next",
		done: "Done",
		view: "View",
		download: "Download",
		downloading: "Downloading...",
		print: "Print",
		share: "Share",
		refresh: "Refresh",
		yes: "Yes",
		no: "No",
		all: "All",
		none: "None",
		optional: "Optional",
		required: "Required",
		select: "Select",
		filter: "Filter",
		soon: "Soon",
		unavailable: "Unavailable",
		status: "Status",
		actions: "Actions",
		details: "Details",
		notes: "Notes",
		date: "Date",
		month: "Month",
		amount: "Amount",
		total: "Total",
		call: "Call",
		whatsapp: "WhatsApp",
		directions: "Directions"
	},
	units: {
		mlShort: "ml",
		litreShort: "L",
		gramShort: "g",
		kgShort: "kg",
		pcSingular: "pc",
		pcPlural: "pcs",
		pktSingular: "pkt",
		pktPlural: "pkts",
		litreLong: "litre (1000 ml)",
		kgLong: "kg (1000 g)",
		pieceLong: "piece",
		packetLong: "packet",
		unitWordLitre: "litres",
		unitWordKg: "kilograms",
		unitWordMl: "ml",
		unitWordGram: "gram",
		unitWordPiece: "piece",
		unitWordPacket: "packet"
	},
	frequencies: {
		DAILY: "Daily",
		ALTERNATE_DAYS: "Alternate Days",
		WEEKDAYS: "Weekdays (Mon–Fri)",
		WEEKENDS: "Weekends (Sat–Sun)",
		EVERY_N_DAYS: "Every {{count}} Days",
		EVERY_N_DAYS_GENERIC: "Every N Days",
		SELECTED_WEEKDAYS: "Selected Weekdays"
	},
	weekdaysShort: {
		MON: "Mon",
		TUE: "Tue",
		WED: "Wed",
		THU: "Thu",
		FRI: "Fri",
		SAT: "Sat",
		SUN: "Sun"
	},
	exceptionTypes: {
		VACATION: "Vacation",
		SKIP_DELIVERY: "Skip Delivery",
		QUANTITY_OVERRIDE: "Quantity Override",
		EXTRA_REQUIREMENT: "Extra Milk / Planned Extra"
	},
	leaveTypes: {
		PLANNED: "Planned Leave",
		SICK: "Sick Leave",
		EMERGENCY: "Emergency Leave",
		WEEKLY_OFF: "Weekly Off",
		OTHER: "Other Leave"
	},
	shifts: {
		ALL_SHIFTS: "All Shifts",
		MORNING: "Morning Shift",
		EVENING: "Evening Shift"
	},
	cancellationSources: {
		SHOP_HOLIDAY: "Shop Holiday",
		CUSTOMER_VACATION: "Customer Vacation",
		CUSTOMER_SKIP: "Customer Skip",
		PLANNED_EXCEPTION: "Planned Exception",
		RECONCILIATION: "Schedule Reconciliation",
		MANUAL: "Manual Cancel",
		CANCELLED: "Cancelled"
	},
	accountBalance: {
		dueAmount: "{{amount}} Due",
		advanceAmount: "{{amount}} Advance",
		settled: "Settled"
	},
	paymentMethods: {
		CASH: "Cash",
		UPI: "UPI",
		BANK_TRANSFER: "Bank Transfer",
		CHEQUE: "Cheque",
		OTHER: "Other"
	},
	duration: {
		secondsShort: "{{s}}s",
		minutesSeconds: "{{m}}m {{s}}s",
		hoursMinutes: "{{h}}h {{m}}m",
		daysHours: "{{d}}d {{h}}h"
	},
	validation: {
		quantityRequired: "Quantity is required.",
		validPositiveNumber: "Enter a valid positive number.",
		max3DecimalPlaces: "Use at most 3 decimal places for {{unit}} (e.g., 1.5 or 0.25).",
		quantityGreaterThanZero: "Quantity must be greater than zero.",
		wholeIntegerForUnit: "Enter a whole integer for {{unit}}.",
		quantityPositiveInteger: "Quantity must be a positive whole number.",
		rateRequired: "Rate in ₹ is required.",
		validPositiveRupee: "Enter a valid positive rupee amount.",
		max2DecimalPlacesPaise: "Enter at most 2 decimal places for paise.",
		rateGreaterThanZero: "Rate must be greater than ₹0.",
		validRupeeAmount: "Enter a valid rupee amount (e.g., 50 or 25.50).",
		amountCannotBeNegative: "Amount cannot be negative."
	}
};
// src/i18n/locales/en-IN/employee.ts
var employeeEn = {
	dashboard: {
		pageTitle: "My Route & Customers",
		loadingLabel: "Loading employee dashboard",
		loadError: "Unable to load employee dashboard.",
		welcome: "Welcome, {{name}}",
		preferredShiftLine: "{{code}} · Preferred Shift: {{shift}}",
		assignedActiveCount: "Assigned Active Customers",
		pausedCount: "Paused Customers",
		assignedRoutes: "Assigned Routes",
		noSpecificRoute: "No specific route",
		scheduledLeavesTitle: "Your Scheduled Leaves",
		temporaryCoverageTitle: "Temporary Route Coverage",
		activeTodayCount: "{{count}} active today",
		coveredCustomersCount: "{{count}} customer(s)",
		routeCoverageLine: "Route: {{name}} ({{locality}})",
		customerCoverageLine: "Customer: {{code}} · {{name}}",
		assignedCoverageRoute: "Assigned coverage route",
		expectedReqTitle: "Expected Daily Requirement",
		expectedReqSubtitle: "Expected milk & dairy quantities for your assigned active customers (planning forecast only).",
		selectReqDateAria: "Select requirement date",
		loadingReqLabel: "Loading expected route requirement",
		reqLoadError: "Unable to load daily requirement.",
		scheduledCustomersDate: "Scheduled Customers ({{date}})",
		deliveryLinesCount: "{{count}} delivery lines",
		morningShiftQty: "Morning Shift Qty",
		eveningShiftQty: "Evening Shift Qty",
		adjustmentsSummaryPrefix: "Includes today's operational adjustments:",
		tempCoverageLines: "{{count}} temporary route coverage line(s)",
		qtyOverrideLines: "{{count}} qty override(s)",
		plannedExtraLines: "{{count}} planned extra(s)",
		colProduct: "Product",
		colMorning: "Morning",
		colEvening: "Evening",
		colTotalExpected: "Total Expected",
		noScheduledDeliveriesDate: "No active deliveries scheduled for you on {{date}}.",
		todaySheetTitle: "Today's Delivery Sheet ({{date}})",
		todaySheetSubtitle: "Mark stops delivered, record skips, or view route-ordered stop details.",
		openDailySheetBtn: "Open Daily Sheet",
		assignedStops: "Assigned Stops",
		pendingStops: "Pending",
		completedStops: "Completed",
		exceptionsStops: "Exceptions",
		pickupQueueTitle: "Today's Store Pickup Queue ({{date}})",
		pickupQueueSubtitle: "Counter collections, quantity adjustments, and pending pickups for your shop.",
		openPickupQueueBtn: "Open Pickup Queue",
		pickupScheduledItems: "Scheduled Items",
		pickupPendingItems: "Pending",
		pickupCollectedPartial: "Collected / Partial",
		pickupNotCollectedHandled: "Not Collected (By You: {{count}})",
		pickupStopsSub: "{{count}} customer stops",
		pickupPartialSub: "{{count}} partial · {{cancelled}} cancelled",
		posWorkspaceTitle: "Walk-in POS Counter",
		posWorkspaceActiveSub: "POS counter permissions and standard-rate catalog view are active.",
		posWorkspacePausedSub: "POS sales remain paused platform-wide while foundation setup is underway.",
		posWorkspaceShopDisabledSub: "POS sales are currently turned off in shop settings by your owner.",
		openPosBtn: "Open POS Workspace",
		myAssignedCustomersTitle: "My Assigned Customers",
		searchCustomersPlaceholder: "Search name, code, mobile, locality...",
		filterRouteAria: "Filter by route",
		allAssignedRoutes: "All Assigned Routes",
		filterShiftAria: "Filter by shift",
		shiftAll: "All Shifts",
		shiftMorning: "Morning",
		shiftEvening: "Evening",
		shiftBoth: "Both",
		loadingCustomersLabel: "Loading assigned customers",
		customersLoadError: "Unable to load assigned customers.",
		noCustomersTitle: "No assigned customers",
		noCustomersDesc: "Customers assigned to you by your milk shop owner will appear here.",
		nearLandmark: "Near {{landmark}}",
		milkFallback: "Milk",
		notePrefix: "Note:",
		openingBalanceLabel: "Opening Balance:",
		viewSubscriptionsBtn: "View Subscriptions",
		subsModalTitle: "{{name}} — Subscriptions",
		scheduleViewOnly: "Schedule View Only",
		loadingSchedulesLabel: "Loading customer schedules",
		subsLoadError: "Unable to load subscriptions.",
		noRecurringSubs: "No recurring subscriptions configured for this customer.",
		productFallback: "Product",
		quantityLabel: "Quantity:",
		frequencyLabel: "Frequency:",
		effectiveFromLabel: "Effective from {{date}}",
		untilBeforeLabel: "until before {{date}}",
		simplified: {
			showForecastBtn: "View forecast",
			hideForecastBtn: "Hide forecast"
		}
	},
	responsibilities: {
		HOME_DELIVERY_ONLY: "Home Delivery Only",
		STORE_PICKUP_ONLY: "Store Pickup Only",
		POS_ONLY: "Walk-in POS Only",
		HOME_DELIVERY_AND_STORE_PICKUP: "Home Delivery & Store Pickup",
		HOME_DELIVERY_AND_POS: "Home Delivery & Walk-in POS",
		STORE_PICKUP_AND_POS: "Store Pickup & Walk-in POS",
		ALL_OPERATIONS: "Home Delivery, Store Pickup & Walk-in POS"
	},
	profile: {
		pageTitle: "My Profile",
		loadingLabel: "Loading employee profile",
		loadError: "Unable to load employee profile.",
		roleSubtitle: "Delivery Employee",
		registeredMobile: "Registered Mobile",
		email: "Email",
		milkShop: "Milk Shop",
		lastSignIn: "Last Sign-In",
		responsibility: "Operational Responsibility",
		preferredShift: "Preferred Shift",
		joiningDate: "Joining Date",
		locality: "Locality",
		assignedRoutes: "Assigned Routes",
		routeNotRequired: "Not required (no home delivery assigned)",
		permissionsTitle: "Assigned Account Permissions (Read-Only)",
		viewPermissionsBtn: "View permissions",
		hidePermissionsBtn: "Hide permissions",
		allowed: "Allowed",
		restricted: "Restricted",
		enabled: "Enabled",
		disabled: "Disabled",
		permHandleHomeDelivery: "Handle home delivery:",
		permViewCustomers: "View assigned customers:",
		permMarkDelivery: "Mark daily delivery:",
		permUpdateQty: "Adjust delivered quantity:",
		permCancel: "Record customer skip/cancel:",
		permAddExtra: "Add extra items on route:",
		permUndoOwn: "Undo own mark (15 min):",
		permBulkMark: "Bulk mark deliveries:",
		permHandleStorePickup: "Handle store pickups:",
		permViewPickupQueue: "View scheduled pickup queue:",
		permConfirmStorePickup: "Confirm store pickup:",
		permAdjustPickupQuantity: "Adjust pickup quantity:",
		permAddExtraPickupItems: "Add extra pickup items:",
		permMarkPickupNotCollected: "Mark pickup not collected:",
		permHandlePosSales: "Handle walk-in POS sales:",
		permViewPosCatalog: "View POS standard-rate catalog:",
		permCreatePosSale: "Create walk-in POS sale:",
		permApplyPosDiscount: "Apply POS counter discount:",
		permCancelPosSale: "Cancel walk-in POS sale:",
		permRefundPosSale: "Process POS refund:",
		permAccessPosReceipts: "Access POS counter receipts:",
		permViewBalance: "View customer balance:",
		permCollectPayment: "Collect payments:"
	},
	pickupsPlaceholder: {
		pageTitle: "Store Pickup",
		heading: "Store pickup access is active",
		description: "Your account is authorized for store pickup permissions. The daily counter queue, customer search, and collection confirmation workflow will be enabled in the next release.",
		accessDenied: "You do not have permission to view store pickups.",
		loadError: "Unable to verify store pickup permissions right now.",
		capabilitiesTitle: "Verified Store Pickup Permissions",
		readOnlySubscription: "Shop subscription is currently read-only. Updates will remain disabled until the owner renews.",
		safeguardsNote: "All future pickup actions are scoped strictly to your shop, enforce invoice locks, and record staff audit history."
	},
	deliveries: {
		pageTitle: "Daily Delivery Sheet",
		todayHeader: "TODAY · {{date}}",
		fallbackHeading: "My Route Sheet",
		refreshBtn: "Refresh",
		preparingBtn: "Preparing...",
		prepareSheetBtn: "Prepare Today's Sheet",
		readOnlyTitle: "Read-Only Mode",
		readOnlyDesc: "Shop subscription is currently restricted. You can view your delivery sheet, but updates are disabled until renewed by the shop owner.",
		routeCompletion: "Route Completion",
		stopsProgress: "{{handled}} / {{total}} stops ({{pct}}%)",
		totalStops: "Total Stops",
		pendingStops: "Pending Stops",
		completedStops: "Completed",
		exceptionsStops: "Exceptions",
		loadAndDeliveredTitle: "Load & Delivered Quantities",
		loadSummaryToggle: "Load & Delivered Summary ({{count}})",
		filterPending: "Pending",
		filterCompleted: "Completed",
		filterAllStops: "All Stops",
		filterPendingCount: "Pending ({{count}})",
		filterCompletedCount: "Completed ({{count}})",
		filterAllStopsCount: "All Stops ({{count}})",
		searchPlaceholder: "Search customer, code, mobile, address...",
		clearSearchAria: "Clear customer search",
		selectPendingStops: "Select pending stops ({{count}} selected)",
		bulkMarkDeliveredBtn: "Bulk Mark Delivered ({{count}})",
		loadingStopsLabel: "Loading your daily stops",
		loadDeliveriesError: "Unable to load deliveries.",
		emptyTitle: "No delivery stops shown",
		emptyPendingDesc: "Tap \"Prepare Today's Sheet\" to load today's scheduled stops, or switch to \"All Stops\".",
		emptyFilteredDesc: "No delivery stops match your current filter.",
		selectCustomerAria: "Select {{name}}",
		customerFallback: "Customer",
		tempRouteCoverageTag: "· Temporary route coverage",
		notePrefix: "Note:",
		rateMissingAlert: "Product rate missing — ask shop owner to configure rate before marking delivered.",
		callBtn: "Call",
		mapsBtn: "Maps",
		balanceBtn: "Balance",
		collectBtn: "Collect",
		extraItemBtn: "Extra Item",
		savingBtn: "Saving...",
		markDeliveredBtn: "Mark Delivered",
		plannedExtraBadge: "Planned Extra",
		extraBadge: "Extra",
		regularQtyLabel: "Regular",
		todayQtyLabel: "Today",
		scheduledQtyLabel: "Scheduled:",
		deliveredQtyLabel: "Delivered:",
		reasonPrefix: "Reason:",
		itemRateMissing: "Rate missing — owner update required",
		deliverBtn: "Deliver",
		adjustQtyBtn: "Adjust Qty",
		notDeliveredBtn: "Not Delivered",
		skipCancelBtn: "Skip / Cancel",
		undoBtn: "Undo",
		pageSummary: "Page {{page}} of {{totalPages}} ({{total}} stops)",
		previous: "Previous",
		next: "Next",
		skippedTodayTitle: "Skipped Today ({{count}})",
		skippedTodayDesc: "Scheduled skips, vacations, or holidays for today's route (no action required).",
		myCollectedTitle: "My Collected Payments",
		myCollectedSubtitle: "Receipts collected by you from assigned customers.",
		hideBtn: "Hide",
		viewCollectedBtn: "View Collected",
		loadingCollectionsLabel: "Loading your collections",
		noCollectionsYet: "No customer payments collected by you yet.",
		dismissNotificationAria: "Dismiss notification",
		inputUnits: {
			LITRE: "Litres (L)",
			ML: "Millilitres (ml)",
			KG: "Kilograms (kg)",
			GRAM: "Grams (g)",
			PIECE: "Pieces",
			PACKET: "Packets"
		},
		exceptionReasons: {
			CUSTOMER_UNAVAILABLE: "Customer unavailable / door locked",
			CUSTOMER_REQUESTED_SKIP: "Customer requested skip",
			CUSTOMER_ON_VACATION: "Customer on vacation",
			SHOP_CLOSED: "Shop closed / holiday",
			ADDRESS_UNREACHABLE: "Address unreachable / blocked",
			PRODUCT_UNAVAILABLE: "Product out of stock",
			DELIVERY_FAILED: "Delivery failed on route",
			OTHER: "Other reason"
		},
		feedback: {
			paymentRecorded: "Payment {{number}} ({{amount}}) recorded.",
			collectError: "Unable to collect payment.",
			sheetPrepared: "Sheet ready: {{created}} new stop(s) prepared ({{skipped}} already present).",
			prepareError: "Unable to prepare today sheet.",
			stopDelivered: "Stop marked delivered.",
			stopDeliverError: "Unable to mark stop delivered.",
			itemUpdated: "Item delivery updated.",
			itemDeliverError: "Unable to mark item delivered.",
			itemNotDelivered: "Item marked not delivered.",
			itemUpdateError: "Unable to update item.",
			itemCancelled: "Item skipped/cancelled for today.",
			itemCancelError: "Unable to cancel delivery item.",
			extraAdded: "Extra item added to stop.",
			extraAddError: "Unable to add extra item.",
			itemReverted: "Item reverted to pending.",
			undoError: "Unable to undo delivery.",
			bulkCompleted: "Bulk completed {{stops}} stop(s) ({{items}} items).",
			bulkCompleteError: "Unable to bulk complete stops.",
			adjustReasonRequired: "Enter a short reason for changing delivered quantity.",
			cancelReasonRequired: "Please enter a cancellation reason.",
			paymentGreaterZero: "Payment amount must be greater than ₹0.",
			chequeRefRequired: "Cheque number / bank reference is required for CHEQUE payments."
		},
		adjustModal: {
			title: "Adjust Delivered Quantity",
			scheduledLine: "Scheduled",
			deliveredQtyLabel: "Delivered Qty",
			unitLabel: "Unit",
			reasonLabel: "Reason *",
			reasonPlaceholder: "e.g., Customer asked for extra half litre today",
			saveBtn: "Save Delivered Qty"
		},
		exceptionModal: {
			cancelTitle: "Skip / Cancel Item for Today",
			notDeliveredTitle: "Mark Item Not Delivered",
			scheduledPrefix: "Scheduled",
			categoryLabel: "Reason Category",
			detailsLabel: "Details",
			detailsOptional: "(optional)",
			detailsPlaceholder: "e.g., Customer out of town today",
			confirmCancel: "Confirm Skip/Cancel",
			confirmNotDelivered: "Confirm Not Delivered"
		},
		extraModal: {
			title: "Add Extra Item — {{name}}",
			subtitle: "Adds a one-time extra item for today only without changing recurring subscriptions.",
			productLabel: "Product",
			selectProductOption: "Select product...",
			quantityLabel: "Quantity",
			unitLabel: "Unit",
			markDeliveredNow: "Mark as delivered immediately",
			notesLabel: "Notes (optional)",
			notesPlaceholder: "e.g., Extra paneer requested at door",
			addingBtn: "Adding...",
			submitBtn: "Add Extra Item"
		},
		bulkModal: {
			title: "Confirm Bulk Mark Delivered",
			bodyPrefix: "You are about to mark all pending items across",
			bodySuffix: "selected stop(s) as delivered with their scheduled quantities.",
			noteLabel: "Optional Note",
			notePlaceholder: "e.g., Morning route completed",
			completingBtn: "Completing...",
			confirmBtn: "Confirm Bulk Complete"
		},
		balanceModal: {
			title: "Customer Balance — {{name}}",
			checkingLabel: "Checking customer balance",
			fetchError: "Unable to fetch customer balance.",
			netAccountBalance: "Net Account Balance",
			openBillsDue: "Open Bills Due",
			openingDues: "Opening Dues"
		},
		collectModal: {
			title: "Collect Payment — {{name}}",
			amountLabel: "Amount (₹) *",
			amountPlaceholder: "e.g. 500",
			modeLabel: "Mode *",
			chequeOption: "Cheque (Cleared)",
			chequeRefLabel: "Cleared Cheque Number / Bank Reference *",
			upiRefLabel: "Reference / UPI Ref (optional)",
			chequeRefPlaceholder: "Enter cleared cheque number & bank...",
			upiRefPlaceholder: "e.g. UPI transaction ref",
			chequeHint: "Cleared-cheque-only: record cheque payments only after bank clearance.",
			notesLabel: "Notes (optional)",
			recordPaymentBtn: "Record Payment"
		}
	},
	pickups: {
		shopPageTitle: "Store Pickups",
		shopHeading: "Daily store pickup queue",
		employeeHeading: "Store pickup queue",
		subtitle: "Track and confirm counter collections for morning and evening shifts.",
		dateLabel: "Pickup date",
		shiftFilterLabel: "Filter by shift",
		generateQueue: "Generate queue",
		prepareQueue: "Prepare queue",
		generating: "Preparing...",
		refresh: "Refresh queue",
		retry: "Try again",
		searchPlaceholder: "Search customer name, mobile, or code...",
		offlineNotice: "You are offline. Reconnect to generate or update pickup records.",
		generatedSuccess: "{{count}} pickup item(s) added to the queue.",
		generatedUpToDate: "Pickup queue is already up to date.",
		confirmedSuccess: "Pickup collection saved.",
		notCollectedSuccess: "Marked as not collected.",
		cancelledSuccess: "Pickup cancelled.",
		moveToDelivery: "Move to delivery",
		moveToDeliveryTitle: "Move item to Home Delivery",
		moveToDeliverySubtitle: "Checks delivery address, route, and employee coverage before moving this pending item.",
		moveToDeliveryReasonLabel: "Reason (optional)",
		moveToDeliveryReasonPlaceholder: "e.g. Customer requested doorstep delivery today",
		moveToDeliveryConfirm: "Move to delivery",
		movedToDeliverySuccess: "Item moved to Home Delivery.",
		undoneSuccess: "Pickup restored to pending.",
		extraAddedSuccess: "Extra pickup item added.",
		actionError: "Could not update this pickup. Please try again.",
		invalidActualQty: "Enter a valid actual quantity greater than zero.",
		invalidExtraQty: "Enter a valid extra quantity.",
		emptyTitle: "No store pickups scheduled",
		emptyDescription: "There are no store pickup items matching the selected date, shift, or filter.",
		billingGateNote: "Activating new store pickup subscriptions remains paused until billing integration is completed.",
		addExtraProduct: "Add extra",
		extraLabel: "Extra",
		scheduledQty: "Scheduled",
		collectedQty: "Collected",
		extraQty: "Extra",
		staffFallback: "Staff",
		lockedForBilling: "Locked for billing",
		markCollected: "Mark collected",
		adjustOrExtra: "Adjust / Extra",
		markNotCollected: "Not collected",
		cancelPickup: "Cancel",
		undo: "Undo",
		viewHistory: "View history",
		actualQtyLabel: "Actual quantity collected",
		extraQtyLabel: "Extra quantity (optional)",
		reasonOptional: "Reason (optional)",
		reasonPlaceholder: "e.g. Customer took less today",
		reasonLabel: "Reason",
		notesOptional: "Notes (optional)",
		saveCollection: "Save collection",
		addExtraTitle: "Add extra pickup item",
		productLabel: "Product",
		selectProductPlaceholder: "Choose a product...",
		quantityLabel: "Quantity",
		markCollectedImmediately: "Mark collected right away",
		addExtraSubmit: "Add item",
		notCollectedTitle: "Mark pickup not collected",
		cancelTitle: "Cancel scheduled pickup",
		undoTitle: "Undo pickup status",
		undoConfirm: "Restore pending",
		historyTitle: "Pickup history",
		historyEmpty: "No history recorded for this item yet.",
		pageOf: "Page {{page}} of {{totalPages}}",
		stats: {
			scheduled: "Scheduled",
			collected: "Collected",
			partialShort: "partial",
			pending: "Pending",
			notCollected: "Not collected"
		},
		shifts: {
			ALL: "All shifts",
			MORNING: "Morning",
			EVENING: "Evening"
		},
		statuses: {
			ALL: "All",
			PENDING: "Pending",
			COLLECTED: "Collected",
			PARTIALLY_COLLECTED: "Partially collected",
			NOT_COLLECTED: "Not collected",
			CANCELLED: "Cancelled"
		},
		progressTitle: "Today's Pickup Progress",
		progressSummary: "{{handled}} / {{total}} handled ({{pct}}%)",
		quickFilters: {
			pendingCount: "Pending ({{count}})",
			completedCount: "Completed ({{count}})",
			allCount: "All ({{count}})",
			specificStatuses: "Specific statuses"
		},
		reasons: {
			CUSTOMER_UNAVAILABLE: "Customer did not arrive",
			CUSTOMER_REQUESTED_SKIP: "Customer asked to skip",
			CUSTOMER_ON_VACATION: "Customer on vacation",
			PRODUCT_UNAVAILABLE: "Product out of stock",
			SHOP_CLOSED: "Shop closed",
			OTHER: "Other"
		},
		events: {
			PICKUP_GENERATED: "Scheduled pickup created",
			PICKUP_CONFIRMED: "Pickup confirmed",
			PICKUP_QUANTITY_ADJUSTED: "Quantity adjusted",
			PICKUP_EXTRA_ADDED: "Extra item added",
			PICKUP_MARKED_NOT_COLLECTED: "Marked not collected",
			PICKUP_CANCELLED: "Pickup cancelled",
			PICKUP_UNDONE: "Restored to pending"
		}
	},
	pos: {
		pageTitle: "Walk-in POS",
		loadingLabel: "Loading POS workspace",
		loadError: "Unable to load POS workspace.",
		heading: "Walk-in POS Counter Foundation",
		subtitle: "View your assigned counter permissions, shop rules, and read-only standard pricing.",
		gatePlatformClosedTitle: "Walk-in POS is currently paused platform-wide",
		gatePlatformClosedBody: "Checkout and receipt generation remain disabled until the Walk-in POS release is activated.",
		gateShopDisabledTitle: "Walk-in POS is disabled for your shop",
		gateShopDisabledBody: "Your shop owner can turn on Walk-in POS sales in shop settings once counter billing is activated.",
		gateActiveNotice: "Walk-in POS foundation and standard-rate catalog preview are active for your shop.",
		readOnlySubscription: "Shop subscription is currently read-only. Future POS checkout actions require an active plan.",
		permissionsHeading: "Assigned POS Permissions",
		perms: {
			canHandlePosSales: "Handle walk-in POS sales",
			canViewPosCatalog: "View POS standard-rate catalog",
			canCreatePosSale: "Create walk-in POS sale",
			canApplyPosDiscount: "Apply counter discounts",
			canCancelPosSale: "Cancel walk-in POS sale",
			canRefundPosSale: "Process POS refunds",
			canAccessPosReceipts: "Access POS receipts"
		},
		counterRulesHeading: "Shop Counter Rules",
		rules: {
			receiptPrefix: "Receipt prefix",
			discounts: "Counter discounts",
			discountsWithMax: "Allowed (up to {{percent}}%)",
			customerAssociation: "Customer association",
			walkInCredit: "Walk-in credit sales"
		},
		safeguardsNote: "Standard product rates apply only to walk-in sales. Customer dues, invoices, and route balances remain restricted unless separately authorized.",
		catalogHeading: "Standard-Rate POS Catalog Preview",
		catalogSubtitle: "Read-only standard selling rates effective today.",
		searchCatalogPlaceholder: "Search product name or code...",
		filterCategoryAria: "Filter POS catalog by category",
		allCategories: "All Categories",
		loadingCatalogLabel: "Loading POS catalog",
		catalogError: "Unable to load POS catalog.",
		emptyCatalogTitle: "No products found",
		emptyCatalogDesc: "No active products match your search or category filter.",
		colCode: "Code",
		colProduct: "Product",
		colCategory: "Category",
		colPricingUnit: "Unit",
		colStandardRate: "Standard Rate",
		rateMissing: "Rate missing",
		entitlement: {
			blockedTitle: "Walk-in POS module is currently {{status}} for this shop",
			blockedBody: "Your employee POS permissions remain saved, and live POS access will resume once the shop entitlement is active."
		}
	},
	modules: {
		preservedNoticeTitle: "Some Assigned Permissions Are Currently Paused by Shop Entitlements",
		preservedTrackItem: "{{module}} ({{status}})",
		names: {
			DELIVERY: "Home Delivery",
			PICKUP: "Store Pickup",
			POS: "Walk-in POS"
		},
		statuses: {
			ACTIVE: "Active",
			UPCOMING: "Upcoming",
			EXPIRED: "Expired",
			REVOKED: "Revoked",
			NOT_ENTITLED: "Not Entitled"
		}
	}
};
// src/i18n/locales/en-IN/finance.ts
var financeEn = {
	invoices: {
		eligibility: {
			READY: "Ready to Bill",
			ALREADY_INVOICED: "Invoiced",
			SUPPLEMENTAL_CANDIDATE: "Supplemental Ready",
			BLOCKED_PENDING: "Blocked (Pending Items)",
			BLOCKED_UNRESOLVED_RATE: "Blocked (Missing Rate)",
			DEFAULT: "No Billable Deliveries"
		},
		periodStatus: {
			OPEN: "OPEN",
			CLOSED: "CLOSED"
		},
		jobStatus: {
			PENDING: "Pending",
			RUNNING: "Running",
			COMPLETED: "Completed",
			PARTIAL: "Partial",
			FAILED: "Failed"
		},
		jobItemStatus: {
			GENERATED: "Generated",
			ALREADY_GENERATED: "Already Billed",
			SKIPPED: "Skipped",
			FAILED: "Failed",
			BLOCKED: "Blocked"
		},
		invoiceStatus: {
			POSTED: "Posted",
			VOIDED: "Voided",
			DRAFT: "Draft"
		},
		paymentStatus: {
			PAID: "Paid",
			PARTIALLY_PAID: "Partially Paid",
			UNPAID: "Unpaid",
			VOIDED: "Voided"
		},
		allocationStatus: {
			ACTIVE: "Active",
			REVERSED: "Reversed",
			UNALLOCATED: "Unallocated"
		},
		creditSourceType: {
			PAYMENT: "Payment",
			ADVANCE_CREDIT: "Advance Credit",
			OPENING_ADVANCE: "Opening Advance",
			CREDIT_ADJUSTMENT: "Credit Adjustment"
		},
		monthly: {
			pageTitle: "Monthly Bills & Invoices",
			controls: {
				billingMonthLabel: "Billing Month (IST Calendar Month)",
				dateRangeSummary: "{{start}} to {{end}} ({{days}}d)",
				periodStatusPrefix: "Period {{status}}",
				monthCompleted: "Completed Month (Posting Allowed)",
				monthInProgress: "In-Progress Month (Preview Only)",
				exportCsv: "Export CSV",
				bulkGenerateDisabledTitle: "Bulk bill generation is enabled after the calendar month completes.",
				bulkGenerateEnabledTitle: "Generate monthly bills in batch",
				bulkGenerate: "Bulk Generate Bills",
				closePeriod: "Close Period",
				reopenPeriod: "Reopen Period"
			},
			simplified: {
				guidedTitle: "Monthly Billing Workflow",
				guidedSubtitle: "Follow 3 steps to preview ready customers, resolve blockers, and generate monthly bills.",
				step1Title: "1. Select Billing Month",
				step2Title: "2. Preview Eligible Customers & Amounts",
				step3Title: "3. Confirm Bill Generation",
				step3Helper: "Bills are locked against source deliveries and use integer-paise math.",
				previewEligibleBtn: "Review Eligible Customers",
				periodClosedNote: "This billing period is closed.",
				readOnlyNote: "Read-only subscription mode.",
				blockersTitle: "Billing Blockers Need Attention",
				showBlockedPendingBtn: "View Pending Items ({{count}})",
				showBlockedRateBtn: "View Missing Rates ({{count}})",
				blockersBreakdown: "{{pending}} pending delivery item(s) · {{missingRate}} item(s) missing product rates",
				advancedPeriodShow: "More billing tools",
				advancedPeriodHide: "Hide extra tools",
				readinessShow: "Review individual customers ({{count}})",
				readinessHide: "Hide customer list",
				readinessCompactMeta: "{{ready}} ready · {{billed}} billed · {{blocked}} blocked",
				bulkDownloadShow: "Bulk PDF / ZIP download",
				bulkDownloadHide: "Hide bulk download"
			},
			feedback: {
				periodClosed: "Billing period {{month}} closed cleanly.",
				periodCloseError: "Unable to close billing period.",
				periodReopened: "Billing period {{month}} reopened.",
				periodReopenError: "Unable to reopen billing period.",
				batchRetried: "Retried batch {{jobNumber}}: {{generated}} generated, {{failed}} failed.",
				batchRetryError: "Unable to retry bulk billing job.",
				pdfDownloadError: "Unable to download monthly invoice PDF."
			},
			summary: {
				loading: "Loading {{month}} billing summary...",
				loadError: "Unable to load monthly billing summary.",
				kpi: {
					readyToBill: "Ready to Bill",
					supplementalCount: "{{count}} supplemental",
					postedBills: "Posted Bills",
					customersBilled: "{{count}} customers billed",
					blockedItems: "Blocked Items",
					blockedBreakdown: "{{pending}} pending · {{missing}} missing rates",
					unbilledDelivered: "Unbilled Delivered",
					preCutoverExcl: "{{count}} pre-cutover excl.",
					totalBilled: "Total Billed",
					postedBillsSub: "{{month}} posted bills"
				},
				completenessError: "Unable to verify monthly delivery completeness.",
				missingTitle: "{{count}} expected delivery occurrence(s) missing in {{month}} (checked through {{date}})",
				reconcileDeliveriesLink: "Reconcile Daily Deliveries",
				missingBodyPrefix: "Monthly bills and period closing are blocked for affected customers until missing dates are generated or suppressed:",
				missingMoreSuffix: " +{{count}} more"
			},
			readiness: {
				title: "Customer Billing Readiness ({{month}})",
				subtitle: "Preview itemized calendar-month totals before posting bills or creating supplemental bills.",
				searchPlaceholder: "Search customer...",
				filters: {
					ALL: "All Statuses",
					READY: "Ready to Bill",
					SUPPLEMENTAL_CANDIDATE: "Supplemental Ready",
					ALREADY_INVOICED: "Already Invoiced",
					BLOCKED_PENDING: "Blocked Pending",
					BLOCKED_UNRESOLVED_RATE: "Blocked Missing Rate"
				},
				loading: "Checking month billing readiness",
				loadError: "Unable to load billing readiness.",
				emptyTitle: "No matching customer activity for this month",
				emptyDescription: "Try clearing your search or selecting another billing month.",
				table: {
					customer: "Customer",
					status: "Status",
					deliveredBlocked: "Delivered / Blocked",
					unbilledValue: "Unbilled Value",
					regularBill: "Regular Bill",
					actions: "Actions"
				},
				preCutoverRow: "{{count}} pre-cutover excl.",
				unbilledRow: "{{count}} unbilled",
				blockedRow: "{{pending}} pend · {{noRate}} no-rate",
				viewBill: "View Bill",
				suppSuffix: "+{{count}} supp.",
				previewBill: "Preview / Bill",
				preview: "Preview",
				pdfBtn: "PDF",
				saveBtn: "Save",
				savingBtn: "...",
				downloadPdfAria: "Download PDF for {{target}}",
				shareTitleHint: "Share {{target}}",
				shareWhatsappAria: "Share {{target}} on WhatsApp",
				whatsappBtn: "WhatsApp",
				supplementalBtn: "Supplemental"
			},
			bulkJobs: {
				loadError: "Unable to load bulk billing runs.",
				title: "Bulk Billing Runs ({{month}})",
				stats: "Selected {{selected}} · Generated {{generated}} · Already Billed {{already}} · Skipped {{skipped}} · Failed {{failed}}",
				remainingSuffix: " · Remaining {{count}}",
				resumeBatch: "Resume Batch"
			},
			ledger: {
				title: "Invoices Ledger",
				monthOnly: "{{month}} only",
				overdueOnly: "Overdue only",
				docStatus: {
					ALL: "All Doc Status",
					POSTED: "Posted",
					VOIDED: "Voided"
				},
				paymentStatus: {
					ALL: "All Payment Status",
					UNPAID: "Unpaid",
					PARTIALLY_PAID: "Partially Paid",
					PAID: "Paid"
				},
				searchPlaceholder: "Search invoice # or customer...",
				loading: "Loading invoices",
				loadError: "Unable to load invoices ledger.",
				emptyTitle: "No invoices found",
				emptyDescription: "Adjust filters or generate monthly bills from Customer Billing Readiness above.",
				bulkDownload: {
					selectedCount: "{{count}} selected",
					limitMeta: "(max {{limit}} per download · {{total}} matching)",
					deselectPage: "Deselect Page",
					selectPage: "Select Page",
					selecting: "Selecting...",
					selectFirstFiltered: "Select First {{limit}} Filtered",
					selectAllFiltered: "Select All Filtered ({{total}})",
					generatingCombinedPdf: "Generating Combined PDF...",
					downloadCombinedPdf: "Download Combined PDF",
					preparingZip: "Preparing ZIP...",
					downloadZip: "Download ZIP (Individual PDFs)",
					limitWarning: "You selected {{count}} invoices, which exceeds the single-batch limit of {{limit}}. Trim to {{limit}} or narrow your filters to download in batches.",
					trimToLimit: "Trim to {{limit}}",
					dismissMsgAria: "Dismiss download message",
					noMatchingNotice: "No matching invoices found for current filters.",
					partialSelectedNotice: "Selected the first {{selected}} of {{total}} matching invoices (max {{limit}} per download). Narrow filters or move to the next page for the rest.",
					allSelectedNotice: "Selected all {{count}} matching invoice(s).",
					trimmedNotice: "Selection trimmed to the maximum batch of {{limit}} invoices.",
					selectFilteredError: "Unable to select filtered invoices.",
					downloadedSuccess: "Downloaded {{filename}} ({{count}} invoice(s)).",
					cancelledNotice: "Bulk invoice download cancelled.",
					downloadError: "Unable to download selected invoices."
				},
				table: {
					selectPageAria: "Select all invoices on this page",
					billHash: "Bill #",
					customer: "Customer",
					month: "Month",
					dueDate: "Due Date",
					total: "Total",
					remaining: "Remaining",
					status: "Status",
					actions: "Actions",
					selectInvoiceAria: "Select invoice {{bill}} for {{customer}}",
					customerFallback: "Customer",
					supplementalType: "Supplemental",
					monthlyBillType: "Monthly Bill",
					daysOverdue: "{{days}}d overdue",
					partialShort: "Partial",
					previewPdfBtn: "Preview PDF",
					printAria: "Print A4 {{bill}}",
					printBtn: "Print",
					dueMobile: "Due {{date}}",
					partialWithAmt: "Partial ({{amount}})",
					unpaidWithAmt: "Unpaid ({{amount}})",
					openBill: "Open Bill",
					pagination: "Page {{page}} of {{totalPages}} ({{total}} bills)",
					previous: "Previous",
					next: "Next"
				}
			},
			closeModal: {
				title: "Close Billing Period ({{month}})",
				descriptionPrefix: "Closing freezes deliveries, rates, bills, and financial edits for",
				descriptionSuffix: "This fails safely if any pending deliveries, missing expected deliveries, incomplete bulk billing jobs, missing rates, unbilled delivered items, or financial reconciliation errors remain.",
				notesLabel: "Closing Notes (optional)",
				notesPlaceholder: "e.g., Monthly books verified and closed",
				confirmLabel: "I confirm {{month}} billing is complete and ready to close.",
				closing: "Closing...",
				submit: "Close Period"
			},
			reopenModal: {
				title: "Reopen Billing Period ({{month}})",
				reasonLabel: "Reason for Reopening *",
				reasonPlaceholder: "e.g., Late customer delivery correction required",
				reopening: "Reopening...",
				submit: "Reopen Period"
			}
		},
		detail: {
			pageTitleFallback: "Monthly Milk Bill",
			backToBills: "Back to Monthly Bills",
			previewPdf: "Preview PDF",
			downloadPdf: "Download PDF",
			printA4: "Print A4",
			shareTitleHint: "Share {{bill}}",
			shareWhatsapp: "Share via WhatsApp",
			reminderTitleHint: "Payment Reminder · {{name}}",
			remindDue: "Remind Due",
			recordPayment: "Record Payment",
			supplementalBillBtn: "Supplemental Bill ({{count}})",
			voidBillBtn: "Void Bill",
			reissuing: "Reissuing...",
			reissueReplacement: "Reissue Replacement",
			loading: "Loading invoice detail",
			loadError: "Unable to load invoice.",
			voidError: "Unable to void invoice.",
			reissueError: "Unable to reissue replacement invoice.",
			pdfDownloadError: "Unable to download monthly invoice PDF.",
			activeAllocationsNotePrefix: "Note: This bill has {{amount}} in active allocations. Unallocate or reverse the linked payment allocation(s) first before voiding this bill",
			openPaymentReceipt: "Open Payment Receipt",
			voidedBannerBadge: "VOIDED BILL",
			voidedByOwnerFallback: "Voided by shop owner",
			supplementalMilkBill: "SUPPLEMENTAL MILK BILL",
			monthlyMilkBill: "MONTHLY MILK BILL",
			draftVoided: "Draft / Voided",
			monthMeta: "Month: {{month}}",
			issueDueMeta: "Issue: {{issue}} · Due: {{due}}",
			statusMeta: "Status: {{status}}",
			billedTo: "Billed To",
			deliverySummary: "Delivery Summary",
			daysVisits: "{{days}} delivery day(s) · {{visits}} visit(s)",
			billedItemsCount: "{{count}} billed delivery item(s)",
			linesTable: {
				itemDescription: "Item / Description",
				qty: "Qty",
				rate: "Rate",
				amount: "Amount",
				deliveryItemsSub: "{{count}} delivery item(s)"
			},
			paymentInstructions: "Payment Instructions",
			upiPrefix: "UPI: {{upiId}}",
			totals: {
				deliverySubtotal: "Delivery Subtotal",
				additionalCharge: "Additional Charge",
				discount: "Discount",
				currentBillTotal: "Current Bill Total",
				previousUnpaidDues: "Previous Unpaid Dues (at issue)",
				advanceCreditApplied: "Advance Credit Applied at Issue",
				remainingBalance: "Remaining Balance on This Bill"
			},
			linkedSupplemental: "Linked Supplemental Bills",
			allocations: {
				title: "Payment & Credit Allocations ({{count}})",
				empty: "No payments or credit allocations applied to this bill yet.",
				date: "Date",
				source: "Source",
				amount: "Amount",
				status: "Status",
				paymentReceipt: "Payment Receipt"
			},
			sourceDeliveries: {
				title: "Billed Delivery Items ({{count}})",
				hideItems: "Hide Items",
				showAllItems: "Show All Items",
				dateShift: "Date / Shift",
				product: "Product",
				type: "Type",
				deliveredQty: "Delivered Qty",
				amount: "Amount",
				extraOrder: "Extra Order",
				recurring: "Recurring"
			},
			auditTrail: "Financial Audit Trail",
			voidModal: {
				title: "Void Bill ({{bill}})",
				description: "Voiding unlocks the linked deliveries and posts a reversing ledger entry. You can immediately reissue a replacement bill afterward.",
				reasonLabel: "Void Reason *",
				reasonPlaceholder: "e.g., Missing discount or wrong delivery quantity corrected",
				confirmLabel: "I confirm voiding this monthly milk bill.",
				voiding: "Voiding...",
				confirmVoid: "Confirm Void"
			}
		},
		bulkModal: {
			title: "Generate Bulk Monthly Bills",
			subtitle: "Each customer invoice commits atomically and skips any blocked or already billed customer.",
			completedMonthLabel: "Completed Billing Month",
			previewSummaryTitle: "Ready to bill for {{month}}",
			previewSummaryCounts: "{{eligible}} eligible customer(s) · {{blocked}} blocked customer(s) will be skipped safely",
			advancedFiltersToggle: "Optional due date, route/employee filters & pre-cutover settings",
			dueDateLabel: "Due Date (Optional)",
			filterRouteLabel: "Filter by Route (Optional)",
			allRoutes: "All Routes",
			filterEmployeeLabel: "Filter by Employee (Optional)",
			allEmployees: "All Employees",
			includePreCutover: "Include deliveries strictly before opening balance cutover date",
			generating: "Generating Invoices...",
			runBulkBilling: "Run Bulk Billing",
			runError: "Unable to run bulk monthly billing.",
			retryError: "Unable to retry batch.",
			stats: {
				generated: "Generated",
				alreadyBilled: "Already Billed",
				skipped: "Skipped",
				failedBlocked: "Failed / Blocked",
				remaining: "Remaining"
			},
			processing: "Processing...",
			resumeRemaining: "Resume Remaining ({{count}})",
			retryFailed: "Retry Failed Items",
			newBatch: "New Batch"
		},
		previewModal: {
			supplementalTitle: "Supplemental Bill — {{name}}",
			regularTitle: "Monthly Milk Bill Preview — {{name}}",
			subtitle: "Billing Month: {{month}} · Read-only live estimate until posted",
			billingMonthLabel: "Billing Month",
			dueDateLabel: "Due Date (Optional)",
			periodCoverage: "Period Coverage",
			coverageSummary: "{{days}} days · {{deliveredDays}} delivered days ({{visits}} visits)",
			loading: "Calculating bill preview",
			loadError: "Unable to calculate preview.",
			generateError: "Unable to generate invoice.",
			preCutoverError: "Confirm double-billing safeguard and provide a brief reason before including pre-cutover deliveries.",
			blockersError: "Resolve billing blockers before posting this invoice.",
			cannotFinalizeTitle: "Cannot Finalize Invoice Yet",
			initOpeningBalancesLink: "Initialize Opening Balances",
			openDailyDeliveriesLink: "Open Daily Deliveries",
			missingDatesSample: "Missing dates sample:",
			billingNoticesTitle: "Billing Notices",
			includePreCutoverStrong: "Include deliveries before opening balance cutover date",
			includePreCutoverHelp: "Leave unchecked if those earlier deliveries are already reflected in the customer's opening balance.",
			includePreCutoverItemsAmount: " ({{count}} item(s) totaling {{amount}})",
			preCutoverDatesPrefix: "Pre-cutover dates: {{dates}}",
			confirmPreCutoverLabel: "I confirm these pre-cutover deliveries were NOT already included in the opening balance.",
			preCutoverReasonLabel: "Audit Reason for Including Pre-Cutover Deliveries *",
			preCutoverReasonPlaceholder: "e.g., Opening balance excluded Oct 1–2 deliveries",
			table: {
				itemRateGroup: "Item / Rate Group",
				visits: "Visits",
				totalQty: "Total Qty",
				rate: "Rate",
				amount: "Amount",
				empty: "No completed unlocked deliveries in this period."
			},
			additionalChargeLabel: "Additional Charge (₹ Optional)",
			additionalChargePlaceholder: "e.g., Container deposit or delivery charge",
			discountLabel: "Bill Discount (₹ Optional)",
			discountPlaceholder: "e.g., Spoilage credit or rounding discount",
			billNotesLabel: "Bill Notes (Optional)",
			billNotesPlaceholder: "Optional note printed on this bill",
			totals: {
				deliveriesSubtotal: "Deliveries Subtotal ({{count}} items)",
				additionalCharge: "Additional Charge",
				discount: "Discount",
				currentBillTotal: "Current Bill Total",
				previousUnpaidDues: "Previous Unpaid Dues Snapshot",
				advanceAutoApplied: "Available Advance Auto-Applied",
				projectedNetPayable: "Projected Current Bill Net Payable"
			},
			posting: "Posting Invoice...",
			postSupplemental: "Post Supplemental Invoice",
			postRegular: "Finalize & Post Invoice"
		},
		fulfilment: {
			summaryTitle: "Fulfilment Summary",
			homeDelivery: "Home Delivery",
			storePickup: "Store Pickup",
			homeDeliverySubtotal: "Home Delivery Subtotal",
			storePickupSubtotal: "Store Pickup Subtotal",
			combinedSubtotal: "Combined Subtotal",
			pickupItemsSub: "{{count}} pickup item(s)",
			mixedLabel: "Mixed: Home Delivery & Store Pickup",
			includesExtra: "incl. {{qty}} extra",
			modeCol: "Mode",
			openDailyPickupsLink: "Open Daily Pickups"
		}
	},
	shared: {
		pdfModal: {
			downloadPdf: "Download PDF",
			printA4: "Print A4",
			closeAria: "Close PDF preview",
			mobileHintTap: "Tap",
			mobileHintToSave: "above to open or save",
			mobileHintCleanly: "cleanly on mobile browsers.",
			invoice: {
				defaultTitle: "Monthly Invoice",
				title: "{{label}} · A4 PDF",
				ariaLabel: "Monthly Invoice PDF Preview",
				loadingText: "Generating A4 monthly invoice PDF...",
				errorTitle: "Unable to load invoice PDF",
				fallbackError: "Unable to load monthly invoice PDF. Please try again."
			},
			receipt: {
				refundFallback: "Refund Receipt",
				paymentFallback: "Payment Receipt",
				title: "{{label}} · A4 PDF",
				refundAriaLabel: "Refund Receipt PDF Preview",
				paymentAriaLabel: "Payment Receipt PDF Preview",
				refundLoadingText: "Generating A4 refund receipt PDF...",
				paymentLoadingText: "Generating A4 payment receipt PDF...",
				refundErrorTitle: "Unable to load refund receipt PDF",
				paymentErrorTitle: "Unable to load payment receipt PDF",
				refundFallbackError: "Unable to load refund receipt PDF. Please try again.",
				paymentFallbackError: "Unable to load payment receipt PDF. Please try again."
			}
		},
		whatsappModal: {
			titleFallback: "Share via WhatsApp",
			subtitle: "Preview message before opening WhatsApp",
			closeAria: "Close WhatsApp share modal",
			loading: "Preparing authoritative balances and message preview",
			loadErrorTitle: "Unable to prepare WhatsApp share",
			loadErrorFallback: "Please try again.",
			noPhoneSaved: "No phone saved",
			sourceWhatsapp: "WhatsApp #",
			sourceMobile: "Mobile #",
			phoneMeta: "wa.me/{{number}} ({{source}})",
			invalidPhone: "Invalid or missing phone",
			phoneErrorDefault: "Customer phone number is invalid for WhatsApp sharing.",
			phoneUpdateHint: "Update the customer profile mobile/WhatsApp number first.",
			cards: {
				originalBillAmount: "Original Bill Amount",
				remainingOnBill: "Remaining on Bill",
				paymentReceived: "Payment Received",
				refundAmount: "Refund Amount",
				periodOpening: "Period Opening",
				periodClosing: "Period Closing",
				currentCustomerBalance: "Current Customer Balance",
				availableAdvance: "Available Advance"
			},
			messagePreviewLabel: "Message Preview (editable before opening WhatsApp)",
			resetMessage: "Reset Message",
			pdfGuidanceBase: "WhatsApp deep links open with your message pre-filled, but cannot attach PDF files automatically.",
			pdfGuidanceWebShare: "Use Share PDF via Device on supported mobile/desktop browsers, or download the PDF and attach it manually in WhatsApp.",
			pdfGuidanceManual: "Download the PDF first and attach it manually inside the WhatsApp chat.",
			downloadingPdf: "Downloading PDF...",
			downloadPdf: "Download PDF",
			preparingPdf: "Preparing PDF...",
			sharePdfViaDevice: "Share PDF via Device",
			copied: "Copied",
			copyMessage: "Copy Message",
			openWhatsApp: "Open WhatsApp",
			notices: {
				clipboardUnavailable: "Clipboard access is unavailable in this browser. Select and copy the message text manually.",
				copyFailed: "Unable to copy automatically. Select and copy the message text manually.",
				downloadedManualAttach: "Downloaded {{filename}}. You can now attach it manually inside WhatsApp.",
				pdfDownloadError: "Unable to download the PDF document.",
				directShareUnsupported: "Your browser does not support direct PDF file sharing. Download the PDF below and attach it manually in WhatsApp.",
				directShareUnavailable: "Direct PDF sharing is unavailable on this device/browser. Please download the PDF and attach it manually in WhatsApp."
			}
		}
	},
	payments: {
		paymentStatus: {
			POSTED: "Posted",
			REVERSED: "Reversed"
		},
		targetTypes: {
			INVOICE: "Invoice",
			OPENING_BALANCE: "Opening Balance"
		},
		eligibility: {
			selectCustomer: "Select a customer to load account details and record a payment.",
			accountLoadError: "Unable to load customer account summary. Retry before recording payment.",
			accountLoading: "Loading customer financial account summary...",
			openingBalancePending: "Opening balance initialization is pending for this customer. Import opening balances before recording payments.",
			inactiveWithDues: "Inactive customer with outstanding dues — payment allowed to settle open balance.",
			inactiveNoDues: "Inactive customer currently has no open dues.",
			advanceOnly: "No unpaid invoices or open dues. Any payment recorded will be retained as unapplied advance credit."
		},
		selector: {
			selectedCustomerFallback: "Selected Customer",
			customerLabel: "Customer *",
			clearInvoiceLock: "Clear invoice selection to change customer",
			tiedToInvoice: "Tied to invoice",
			changeCustomer: "Change customer",
			keepSelected: "Keep selected",
			switchCustomer: "Switch",
			searchPlaceholder: "Search name, code, mobile, locality, or address...",
			searchAria: "Search customers for payment",
			clearSearchAria: "Clear customer search",
			loading: "Loading customers...",
			loadError: "Unable to load customers.",
			noMatches: "No matching customers found for “{{query}}”.",
			clearSearch: "Clear search",
			noCustomersYet: "No customers exist in this shop yet. Add a customer before recording payments.",
			listboxAria: "Eligible customers",
			openingPending: "Opening balance initialization pending",
			pagination: "Page {{page}} of {{totalPages}} ({{count}} customers)",
			prev: "Prev",
			next: "Next"
		},
		formModal: {
			title: "Record Customer Payment",
			titleWithCustomer: "Record Customer Payment — {{name}}",
			subtitle: "Any remainder beyond open dues stays safely as unapplied advance credit.",
			validation: {
				selectCustomer: "Please select a customer.",
				accountNotReady: "Customer financial account is not ready for payment recording.",
				manualExceedsAmount: "Total manual allocations cannot exceed payment amount.",
				chequeRefRequired: "Cheque number / bank reference is required for CHEQUE payments.",
				submitError: "Unable to record payment."
			},
			loadingSummary: "Loading customer financial account summary...",
			summaryLoadError: "Unable to load customer financial summary.",
			netLabel: "Net: {{balance}}",
			outstandingDues: "Outstanding Dues",
			unpaidInvoices: "Unpaid Invoices",
			availableAdvance: "Available Advance",
			openingBalanceWarning: "Opening balance ({{amount}} {{type}}) is not yet initialized in the ledger. Import opening balances before posting a payment.",
			reviewAndImport: "Review & Import",
			fields: {
				amountReceived: "Amount Received (₹) *",
				amountPlaceholder: "e.g., 1500",
				paymentDate: "Payment Date *",
				paymentMethod: "Payment Method *",
				chequeClearedOption: "Cheque (Cleared)",
				chequeReferenceLabel: "Cleared Cheque Number / Bank Reference *",
				referenceLabel: "Reference / UTR / Cheque # (Optional)",
				chequeReferencePlaceholder: "Enter cleared cheque number & bank...",
				referencePlaceholder: "e.g., UPI Ref 4129...",
				chequeHint: "Cleared-cheque-only: record cheque payments only after bank clearance.",
				allocationStrategy: "Allocation Strategy",
				strategyFifo: "Oldest Due First (FIFO)",
				strategyManual: "Manual Allocation by Bill",
				notesLabel: "Notes (Optional)",
				notesPlaceholder: "Optional receipt notes"
			},
			previewWarning: "Preview warning.",
			preview: {
				title: "Live Allocation Preview",
				current: "Current: {{balance}}",
				projected: "Projected: {{balance}}",
				manualPrompt: "Enter ₹ to apply to specific unpaid bills / dues:",
				unpaidItem: "Unpaid: {{amount}}",
				dueDate: "Due {{date}}",
				unappliedRetained: "Unapplied Advance Retained"
			},
			saving: "Saving Payment...",
			save: "Save Payment",
			fillFullDue: "Fill Full Due ({{amount}})",
			otherMethodAria: "Other payment method",
			otherMethodOption: "Other (Bank / Cheque)...",
			advancedOptionsToggle: "Date, Reference, Manual Allocation & Notes",
			receiptStep: {
				title: "Payment Recorded — Receipt Ready",
				subtitle: "Receipt {{number}}",
				customer: "Customer",
				method: "Payment Method",
				openFullReceipt: "Open Receipt",
				recordAnother: "Record Another"
			}
		},
		page: {
			pageTitle: "Customer Payments",
			heading: "Payment Receipts & Collections",
			subtitle: "Track Cash, UPI, Bank Transfer & Cheque payments, allocations, and advance credits.",
			exportCsv: "Export CSV",
			recordPayment: "Record Payment",
			simplified: {
				filtersAndExport: "Filters & CSV export",
				openReceipt: "Open Receipt"
			},
			pdfError: "Unable to download payment receipt PDF.",
			loadError: "Unable to load payments.",
			loading: "Loading payments",
			filters: {
				searchPlaceholder: "Search receipt #, ref #, customer...",
				fromDateAria: "From date",
				toDateAria: "To date",
				allModes: "All Modes",
				bankShort: "Bank",
				allStatus: "All Status"
			},
			empty: {
				title: "No customer payments recorded",
				description: "Record Cash, UPI, or Bank payments from customers to clear monthly bills or add advance credits."
			},
			table: {
				receiptNumber: "Receipt #",
				date: "Date",
				customer: "Customer",
				modeRef: "Mode / Ref",
				amount: "Amount",
				allocated: "Allocated",
				unapplied: "Unapplied",
				status: "Status",
				receiptPdf: "Receipt PDF",
				customerFallback: "Customer"
			},
			actions: {
				preview: "Preview",
				saving: "Saving...",
				pdf: "PDF",
				print: "Print",
				whatsapp: "WhatsApp",
				downloadAria: "Download receipt PDF for {{number}}",
				printAria: "Print A4 receipt for {{number}}",
				whatsappAria: "Share {{number}} on WhatsApp",
				shareHint: "Share {{number}}"
			},
			pagination: {
				summary: "Page {{page}} of {{totalPages}} ({{count}} receipts)",
				previous: "Previous",
				next: "Next"
			}
		},
		detail: {
			pageTitleFallback: "Payment Receipt",
			backLink: "Back to Customer Payments",
			loading: "Loading payment receipt",
			loadError: "Unable to load payment receipt.",
			advancedControlsToggle: "Advanced Accounting Controls (Unallocate / Reverse)",
			feedback: {
				allocated: "Allocated {{allocated}} ({{remaining}} remaining unapplied).",
				allocateError: "Unable to allocate unapplied payment credit.",
				reversed: "Payment reversed and linked allocations reopened.",
				reverseError: "Unable to reverse payment.",
				unallocated: "Unallocated {{count}} allocation(s) ({{amount}} returned to unapplied credit).",
				unallocateError: "Unable to unallocate payment.",
				pdfError: "Unable to download receipt PDF."
			},
			actions: {
				previewReceipt: "Preview Receipt",
				downloading: "Downloading...",
				downloadPdf: "Download PDF",
				shareWhatsapp: "Share via WhatsApp",
				printA4: "Print A4",
				allocateCredit: "Allocate Unapplied Credit",
				unallocate: "Unallocate Allocations",
				reversePayment: "Reverse Payment",
				shareHint: "Share {{number}}"
			},
			linkedRefundNote: "Note: This payment has {{amount}} in linked refunds and cannot be reversed.",
			customerPrefix: "Customer:",
			customerFallback: "Customer",
			datePrefix: "Date: {{date}}",
			kpi: {
				receiptAmount: "Receipt Amount",
				allocated: "Allocated",
				refunded: "Refunded",
				unappliedAdvance: "Unapplied Advance"
			},
			meta: {
				paymentMethod: "Payment Method",
				referenceNumber: "Reference Number",
				notes: "Notes"
			},
			reversedBanner: "Reversed: {{reason}} ({{date}})",
			reversedFallback: "Reversed",
			allocations: {
				heading: "Allocations ({{count}})",
				empty: "No allocations applied from this payment yet.",
				date: "Date",
				appliedTo: "Applied To",
				amount: "Amount",
				status: "Status"
			},
			refunds: {
				heading: "Linked Refunds ({{count}})",
				viewReceipt: "View Refund Receipt",
				saving: "Saving...",
				pdf: "PDF",
				whatsapp: "WhatsApp",
				whatsappAria: "Share {{number}} on WhatsApp"
			},
			auditTrail: "Audit Trail",
			allocateModal: {
				title: "Allocate Unapplied Credit ({{amount}})",
				strategyLabel: "Allocation Strategy",
				strategyAuto: "Oldest Due First (Auto)",
				strategyManual: "Manual Per-Bill Allocation",
				openAmount: "Open: {{amount}}",
				submitting: "Allocating...",
				submit: "Apply Allocation"
			},
			reverseModal: {
				title: "Reverse Payment ({{number}})",
				description: "Reversing cancels all active allocations from this receipt and posts a reversing ledger debit.",
				reasonLabel: "Reversal Reason *",
				reasonPlaceholder: "e.g., Cheque bounced or duplicate UPI entry",
				confirmLabel: "I confirm reversing this payment receipt.",
				submitting: "Reversing...",
				submit: "Confirm Reversal"
			},
			unallocateModal: {
				title: "Unallocate Payment ({{number}})",
				description: "Unallocating keeps this payment receipt POSTED while freeing the selected invoice or opening-due allocations back to unapplied customer credit (so invoices can be voided or reallocated).",
				selectPrompt: "Select allocations (leave all unchecked to unallocate all):",
				reasonLabel: "Unallocation Reason *",
				reasonPlaceholder: "e.g., Need to void and reissue monthly invoice",
				confirmLabel: "I confirm unallocating the {{scope}} allocation(s) from this payment.",
				scopeSelected: "{{count}} selected",
				scopeAll: "all active",
				submitting: "Unallocating...",
				submit: "Confirm Unallocate"
			}
		}
	},
	accounts: {
		adjustmentKind: {
			DISCOUNT: "Discount / Waiver",
			ADDITIONAL_CHARGE: "Additional Charge",
			BILLING_CORRECTION: "Billing Correction",
			OUTSTANDING_CORRECTION: "Outstanding Correction",
			PROMOTIONAL_CREDIT: "Promotional Credit",
			OTHER: "Other"
		},
		ledgerDirection: {
			CREDIT: "Credit",
			DEBIT: "Debit"
		},
		recordStatus: {
			POSTED: "Posted",
			REVERSED: "Reversed"
		},
		refundModal: {
			title: "Issue Advance Refund — {{name}}",
			refundableAdvance: "Refundable Unapplied Advance: {{amount}}",
			nonRefundableNote: "Promotional / discount credits ({{amount}}) can offset bills only and are not cash-refundable.",
			validation: {
				exceedsRefundable: "Refund cannot exceed refundable advance ({{amount}}).",
				chequeRefRequired: "Cheque number / bank reference is required for CHEQUE refunds.",
				reasonMinLength: "Please enter a refund reason (at least 3 characters).",
				submitError: "Unable to issue refund."
			},
			fields: {
				creditSource: "Credit Source (Optional)",
				autoSelectSource: "Auto-select matching unapplied credit",
				sourceOption: "{{label}} ({{date}}) — Available {{amount}}",
				refundAmount: "Refund Amount (₹) *",
				amountPlaceholder: "e.g., 200",
				refundDate: "Refund Date",
				method: "Method",
				chequeReferenceLabel: "Cheque Number / Bank Reference *",
				referenceLabel: "Reference # (Optional)",
				chequeReferencePlaceholder: "Enter cheque number & bank...",
				referencePlaceholder: "UPI / Cheque / Cash voucher ref",
				reasonLabel: "Reason *",
				reasonPlaceholder: "e.g., Customer moved out, refunding unused advance"
			},
			submitting: "Issuing Refund...",
			submit: "Issue Refund"
		},
		adjustmentModal: {
			title: "Post Ledger Adjustment — {{name}}",
			subtitle: "Adjustments post directly to the immutable customer ledger.",
			validation: {
				reasonMinLength: "Please provide a clear reason (at least 3 characters).",
				submitError: "Unable to save adjustment."
			},
			fields: {
				adjustmentKind: "Adjustment Kind",
				ledgerDirection: "Ledger Direction",
				creditOption: "Credit (Reduces Customer Due)",
				debitOption: "Debit (Increases Customer Due)",
				amount: "Amount (₹) *",
				amountPlaceholder: "e.g., 100",
				effectiveDate: "Effective Date",
				autoAllocate: "Automatically apply credit to oldest open dues",
				isRefundableCredit: "Eligible for cash refund (unchecked keeps promotional/discount credits non-refundable)",
				reasonLabel: "Reason *",
				reasonPlaceholder: "Explain why this adjustment is being posted"
			},
			submitting: "Posting...",
			submit: "Post Adjustment"
		},
		statementModal: {
			ariaLabel: "Account statement for {{name}}",
			title: "Customer Account Statement",
			istPeriod: "IST Period:",
			closeAria: "Close account statement modal",
			pdfError: "Unable to download account statement PDF.",
			validation: {
				datesRequired: "Please select both start date and end date.",
				invalidFormat: "Please enter valid calendar dates in YYYY-MM-DD format.",
				startAfterEnd: "Start date must be on or before end date.",
				maxRangeExceeded: "Account statements are limited to a maximum of 12 months per request (up to {{date}} for this start date)."
			},
			presets: {
				current_month: "Current Month",
				previous_month: "Previous Month",
				last_3_months: "Last 3 Months",
				last_6_months: "Last 6 Months",
				current_fy: "Current FY (Apr–Mar)",
				custom: "Custom Range"
			},
			fromDateLabel: "From Date (IST)",
			toDateLabel: "To Date (IST)",
			maxRangeHint: "Maximum 12 calendar months per statement.",
			loading: "Preparing customer account statement",
			loadErrorTitle: "Unable to generate account statement",
			loadErrorFallback: "An unexpected error occurred while verifying the customer ledger.",
			unmigratedOpening: {
				title: "Unmigrated Opening Balance Present",
				asOfSuffix: " as of {{date}}",
				body: "An initial opening balance of {{amount}} ({{type}}{{asOf}}) has not been imported into the ledger yet and is excluded from statement totals."
			},
			laterActivity: {
				title: "Later Account Activity Recorded After {{date}}",
				bodyPrefix: "Closing balance as of",
				bodyWas: "was",
				bodyWhereas: ", whereas today's live account balance is"
			},
			summary: {
				openingBalance: "Opening Balance",
				beforeDate: "Before {{date}}",
				billedNet: "Billed (Net)",
				gross: "Gross: {{amount}}",
				paymentsNet: "Payments (Net)",
				reversals: "Reversals: {{amount}}",
				adjustmentsNet: "Adjustments (Net)",
				debitCreditHint: "+Debit / −Credit",
				refundsIssued: "Refunds Issued",
				periodTotal: "Period total",
				closingBalance: "Closing Balance",
				asOfDate: "As of {{date}}"
			},
			ledger: {
				heading: "Chronological Statement Ledger",
				transactionsCount: "{{count}} transaction(s)",
				columns: {
					date: "Date",
					reference: "Reference",
					description: "Description",
					debit: "Debit (Dr)",
					credit: "Credit (Cr)",
					runningBalance: "Running Balance"
				},
				openingTag: "OPENING",
				openingDescription: "Opening Balance Brought Forward (before {{date}})",
				emptyRange: "No transactions posted between {{fromDate}} and {{toDate}}.",
				emptyMobile: "No transactions posted in this period.",
				closingTag: "CLOSING",
				closingDescription: "Period Totals & Closing Balance (as of {{date}})",
				mobileDebit: "+{{amount}} Dr",
				mobileCredit: "-{{amount}} Cr",
				mobileBalance: "Balance: {{balance}}",
				mobileTotals: "Dr {{debits}} · Cr {{credits}}"
			},
			footer: {
				readOnlyNote: "Read-only verified ledger statement · No account balances modified.",
				previewPdf: "Preview A4 PDF",
				printA4: "Print A4",
				downloading: "Downloading...",
				downloadPdf: "Download PDF",
				shareWhatsapp: "Share via WhatsApp",
				shareHint: "Account Statement · {{name}}"
			},
			pdfPreview: {
				title: "Account Statement · {{name}}",
				subtitle: "{{code}} · {{fromDate}} to {{toDate}}",
				ariaLabel: "Account statement PDF preview for {{name}}",
				loadingText: "Generating A4 account statement PDF...",
				errorTitle: "Unable to load account statement PDF",
				fallbackError: "Unable to load account statement PDF."
			}
		},
		tab: {
			loading: "Loading customer account",
			loadError: "Unable to load customer account summary.",
			receiptPdfError: "Unable to download receipt PDF.",
			reverseAdjustmentError: "Unable to reverse financial adjustment.",
			unmigratedWarning: "Opening balance ({{amount}} {{type}}) has not yet been imported into the financial ledger.",
			reviewAndImport: "Review & Import",
			kpi: {
				netBalance: "Net Account Balance",
				openDues: "Open Unpaid Dues",
				openItemsCount: "{{count}} open item(s)",
				unappliedAdvance: "Unapplied Advance",
				advanceBreakdown: "{{refundable}} refundable · {{nonRefundable}} promo/non-refundable",
				currentMonthUnbilled: "Current Month Unbilled",
				deliveredItemsCount: "{{count}} delivered items"
			},
			actions: {
				billingMonthAria: "Billing month",
				previewBillMonth: "Preview / Bill Month",
				recordPayment: "Record Payment",
				addAdjustment: "Add Adjustment",
				issueRefund: "Issue Refund",
				accountStatement: "Account Statement",
				sendReminderWhatsapp: "Send Payment Reminder (WhatsApp)",
				reminderHint: "Payment Reminder · {{name}}",
				shareAdvanceWhatsapp: "Share Advance Balance (WhatsApp)",
				advanceHint: "Advance Update · {{name}}"
			},
			subViews: {
				ledger: "Account Ledger",
				invoices: "Invoices",
				payments: "Payments",
				adjustments: "Adjustments & Refunds"
			},
			ledger: {
				heading: "Chronological Customer Ledger",
				fromDateAria: "Ledger from date",
				toDateAria: "Ledger to date",
				statementPdfShare: "Statement PDF / Share",
				exportCsv: "Export CSV",
				loading: "Loading ledger entries",
				columns: {
					date: "Date",
					entryNumber: "Entry #",
					description: "Description",
					debit: "Debit (Charge)",
					credit: "Credit (Paid)",
					runningBalance: "Running Balance",
					receipt: "Receipt"
				},
				carryForwardTag: "CARRY-FWD",
				openingBeforeRange: "Opening Balance Before Range",
				empty: "No ledger entries in this date range.",
				pdfButton: "PDF",
				periodTotals: "Period Totals & Closing Balance",
				pagination: "Page {{page}} of {{totalPages}}",
				previous: "Previous",
				next: "Next"
			},
			invoices: {
				heading: "Customer Invoices",
				loading: "Loading customer bills",
				empty: "No monthly bills generated for this customer yet.",
				columns: {
					billNumber: "Bill #",
					month: "Month",
					dueDate: "Due Date",
					total: "Total",
					remaining: "Remaining",
					status: "Status",
					action: "Action"
				},
				monthlyBillFallback: "Monthly Bill",
				shareHint: "Share {{label}}",
				whatsapp: "WhatsApp",
				payBill: "Pay Bill"
			},
			payments: {
				heading: "Customer Payments",
				loading: "Loading customer payments",
				empty: "No payments recorded for this customer yet.",
				columns: {
					receiptNumber: "Receipt #",
					date: "Date",
					mode: "Mode",
					amount: "Amount",
					unapplied: "Unapplied",
					status: "Status",
					receiptPdf: "Receipt PDF"
				},
				preview: "Preview",
				saving: "Saving...",
				pdf: "PDF",
				print: "Print",
				whatsapp: "WhatsApp",
				shareHint: "Share {{number}}"
			},
			adjustmentsSection: {
				heading: "Financial Adjustments",
				loading: "Loading adjustments",
				empty: "No manual credits or debit charges recorded.",
				reverse: "Reverse"
			},
			refundsSection: {
				heading: "Customer Refunds",
				loading: "Loading refunds",
				empty: "No advance refunds issued to this customer.",
				viewReceipt: "View Refund Receipt",
				saving: "Saving...",
				downloadPdf: "Download PDF",
				printA4: "Print A4",
				whatsapp: "WhatsApp",
				shareHint: "Share {{number}}"
			},
			reverseAdjustmentModal: {
				title: "Reverse Adjustment ({{number}})",
				reasonLabel: "Reversal Reason *",
				reasonPlaceholder: "e.g., Entered under wrong customer",
				confirmLabel: "I confirm reversing this adjustment.",
				submitting: "Reversing...",
				submit: "Confirm Reversal"
			}
		}
	},
	expensesReports: {
		expenses: {
			status: {
				POSTED: "Posted",
				REVERSED: "Reversed"
			},
			formModal: {
				title: "Record Shop Expense",
				validation: {
					selectCategory: "Please select an active expense category.",
					chequeRefRequired: "Cheque number / bank reference is required for CHEQUE expenses.",
					submitError: "Unable to save expense."
				},
				fields: {
					category: "Category *",
					amount: "Amount (₹) *",
					amountPlaceholder: "e.g., 450",
					date: "Date *",
					paidVia: "Paid Via *",
					vendorLabel: "Vendor / Payee (Optional)",
					vendorPlaceholder: "e.g., HP Petrol Pump",
					chequeReferenceLabel: "Cheque Number / Bank Reference *",
					referenceLabel: "Reference # (Optional)",
					chequeReferencePlaceholder: "Enter cheque number & bank...",
					referencePlaceholder: "Bill / UPI ref",
					descriptionLabel: "Description / Notes (Optional)",
					descriptionPlaceholder: "e.g., Route 2 delivery scooter fuel"
				},
				saving: "Saving...",
				save: "Save Expense"
			},
			page: {
				pageTitle: "Shop Expenses",
				heading: "Shop Expense Register",
				subtitle: "Record milk procurement, fuel, packaging, rent, and miscellaneous expenses with cash/UPI tracking.",
				errors: {
					initDefaults: "Unable to initialize default expense categories.",
					createCategory: "Unable to create expense category.",
					updateCategory: "Unable to update expense category.",
					reverseExpense: "Unable to reverse expense."
				},
				actions: {
					initializing: "Initializing...",
					loadDefaults: "Load Default Categories",
					categories: "Categories",
					exportCsv: "Export CSV",
					addExpense: "Add Expense"
				},
				kpi: {
					totalPosted: "Total Posted Expenses (Filtered)",
					matchingEntries: "Matching Entries",
					activeCategories: "Active Categories"
				},
				filters: {
					searchPlaceholder: "Search expense #, vendor, note...",
					fromDateAria: "From date",
					toDateAria: "To date",
					allCategories: "All Categories",
					mode: "Mode",
					bankShort: "Bank",
					status: "Status"
				},
				loading: "Loading expenses",
				empty: {
					title: "No expenses found",
					description: "Record shop procurement, delivery fuel, packaging, or utility costs here."
				},
				table: {
					expenseNumber: "Expense #",
					date: "Date",
					category: "Category",
					vendorDetails: "Vendor / Details",
					mode: "Mode",
					amount: "Amount",
					status: "Status",
					action: "Action",
					reverse: "Reverse"
				},
				pagination: {
					summary: "Page {{page}} of {{totalPages}}",
					previous: "Previous",
					next: "Next"
				},
				categoriesModal: {
					title: "Manage Expense Categories",
					newPlaceholder: "New custom category name...",
					add: "Add",
					missingPrompt: "Missing standard dairy categories?",
					loading: "Loading...",
					loadDefaults: "Load Default Categories",
					rename: "Rename",
					deactivate: "Deactivate",
					activate: "Activate"
				},
				reverseModal: {
					title: "Reverse Expense ({{number}})",
					reasonLabel: "Reversal Reason *",
					reasonPlaceholder: "e.g., Duplicate fuel bill entry",
					confirmLabel: "I confirm reversing this expense entry.",
					submitting: "Reversing...",
					submit: "Confirm Reversal"
				}
			}
		},
		reports: {
			pageTitle: "Financial Reports & Reconciliation",
			exportCsv: "Export CSV",
			customerFallback: "Customer",
			fulfilmentFilterAria: "Filter by fulfilment mode",
			fulfilmentModes: {
				ALL: "All Fulfilment Modes",
				HOME_DELIVERY: "Home Delivery",
				STORE_PICKUP: "Store Pickup",
				MIXED: "Mixed (Home + Pickup)"
			},
			tabs: {
				billing: "Billing Summary",
				"fulfilment-operations": "Fulfilment & Operations",
				"outstanding-dues": "Outstanding Dues",
				collections: "Collections",
				advances: "Advances",
				expenses: "Expenses",
				"cash-movement": "Cash Movement",
				unbilled: "Unbilled Deliveries",
				"opening-balances": "Opening Balances",
				reconciliation: "Reconciliation Check"
			},
			simplified: {
				moreReportsShow: "More accounting reports ({{count}})",
				moreReportsHide: "Hide accounting reports"
			},
			billing: {
				heading: "Monthly Billing Summary",
				loading: "Loading report",
				loadError: "Unable to load monthly billing summary.",
				postedBills: "Posted Bills",
				voidedBills: "Voided Bills",
				totalBilled: "Total Billed",
				collectedApplied: "Collected / Applied",
				remainingDue: "Remaining Due",
				homeDeliverySubtotal: "Home Delivery Charges",
				storePickupSubtotal: "Store Pickup Charges",
				mixedInvoices: "Mixed Invoices",
				invoicesCountSub: "{{count}} home-only bills",
				pickupMixedCountSub: "{{pickup}} pickup-only · {{mixed}} mixed",
				emptyTitle: "No monthly bills for {{month}}",
				emptyDescription: "Bills generated for this billing month will appear here.",
				table: {
					billNumber: "Bill #",
					customer: "Customer",
					fulfilment: "Fulfilment",
					total: "Total",
					remaining: "Remaining",
					status: "Status"
				}
			},
			operations: {
				heading: "Fulfilment & Daily Operations Report",
				subtitle: "Combined and split home delivery + store pickup quantities, subscriptions, staff activity, and uncollected items.",
				loading: "Loading fulfilment operations report",
				loadError: "Unable to load fulfilment operations report.",
				shiftFilterAria: "Filter by shift",
				searchPlaceholder: "Search customer or product...",
				noRecords: "No operational records found for the selected filters.",
				shifts: {
					ALL: "All Shifts",
					MORNING: "Morning",
					EVENING: "Evening"
				},
				homeSummaryCard: "Home Deliveries (Done / Sched)",
				homeSummarySub: "{{pending}} pending · {{notDeliv}} not delivered",
				pickupSummaryCard: "Store Pickups (Coll+Part / Sched)",
				pickupSummarySub: "{{partial}} partial · {{pending}} pending · {{notColl}} missed",
				supplyValueCard: "Milk Supply Value (Not Cash)",
				supplyValueSub: "Home {{home}} · Pickup {{pickup}}",
				subsModeCard: "Active & Paused Subscriptions",
				subsModeSub: "{{home}} home · {{pickup}} pickup · {{hybrid}} hybrid",
				productConsumptionTitle: "Product Consumption & Quantities (Extras Included, Not Double-Counted)",
				dailySeriesTitle: "Daily Fulfilment Series",
				employeeActivityTitle: "Staff Delivery & Pickup Activity (Non-Financial)",
				pendingUncollectedTitle: "Pending, Cancelled & Uncollected Items",
				subscriptionModesTitle: "Customer Subscriptions by Fulfilment Mode",
				cols: {
					product: "Product",
					scheduled: "Scheduled",
					homeDelivered: "Home Deliv.",
					pickupCollected: "Pickup Coll.",
					combinedActual: "Combined Actual",
					extraIncluded: "Extra Incl.",
					uncollectedCancelled: "Missed / Canc.",
					supplyValue: "Supply Value",
					date: "Date",
					homeCounts: "Home (Deliv/Sched)",
					pickupCounts: "Pickup (Coll/Sched (Part))",
					pendingExcCanc: "Pend / Missed / Canc",
					staff: "Staff Member",
					responsibility: "Responsibility",
					homeActivity: "Home Activity",
					pickupActivity: "Pickup Activity",
					totalActions: "Total Actions",
					pendingQty: "Pending / Shortfall Qty",
					qtyShift: "Qty & Shift"
				}
			},
			dues: {
				heading: "Outstanding Dues & Aging",
				subtitle: "Open customer receivables grouped by due-date age brackets.",
				loading: "Loading dues report",
				loadError: "Unable to load outstanding dues report.",
				aging: {
					openingDues: "Opening Dues",
					notYetDue: "Not Yet Due",
					overdue1to30: "1–30 Days",
					overdue31to60: "31–60 Days",
					overdue61to90: "61–90 Days",
					overdueOver90: ">90 Days"
				},
				table: {
					customer: "Customer",
					openingDue: "Opening Due",
					notYetDue: "Not Yet Due",
					overdue: "Overdue",
					netDue: "Net Due",
					action: "Action"
				},
				daysShort: "({{days}}d)",
				statement: "Statement",
				remind: "Remind",
				reminderHint: "Payment Reminder · {{name}}"
			},
			collections: {
				heading: "Collections Breakdown",
				loading: "Loading collections report",
				loadError: "Unable to load collections report.",
				totalCollected: "Total Collected",
				previousDues: "Previous Month / Opening Dues",
				currentDues: "Current Period Dues",
				advanceUnapplied: "Advance / Unapplied",
				receiptsCount: "{{count}} receipts"
			},
			advances: {
				heading: "Customer Advance Balances",
				subtitle: "Customers holding unapplied advance credits available for upcoming bills or refunds.",
				loading: "Loading advances report",
				loadError: "Unable to load customer advances report.",
				totalLiability: "Total Advance Liability:",
				customersCount: "({{count}} customers)",
				table: {
					customer: "Customer",
					unappliedAdvance: "Unapplied Advance",
					sources: "Sources",
					action: "Action"
				},
				promoTag: " [Promo / Non-Refundable]",
				statement: "Statement",
				notify: "Notify",
				advanceHint: "Advance Update · {{name}}"
			},
			expensesSummary: {
				heading: "Expenses Summary",
				loading: "Loading expenses report",
				loadError: "Unable to load expenses report.",
				totalPosted: "Total Posted Expenses:",
				entriesCount: "({{count}} entries)",
				byCategory: "By Category",
				byMethod: "By Payment Mode"
			},
			cashMovement: {
				heading: "Cash & UPI Inflow / Outflow Movement",
				loading: "Loading cash movement",
				loadError: "Unable to load cash movement report.",
				totalInflow: "Total Inflow",
				expensesOutflow: "Expenses Outflow",
				refundsOutflow: "Refunds Outflow",
				netMovement: "Net Recorded Cash Movement (Not Profit)",
				table: {
					paymentMode: "Payment Mode",
					inflow: "Inflow",
					outflow: "Outflow",
					net: "Net"
				}
			},
			unbilled: {
				heading: "Unbilled Delivered Items",
				loading: "Loading unbilled deliveries",
				loadError: "Unable to load unbilled deliveries report.",
				billableUnbilled: "Billable Unbilled",
				itemsCount: "{{count}} items",
				preCutoverExcluded: "Pre-Cutover Excluded",
				totalUnlocked: "Total Unlocked",
				fulfilmentSplit: "Home {{home}} · Pickup {{pickup}}",
				table: {
					dateShift: "Date / Shift",
					customer: "Customer",
					product: "Product",
					cutover: "Cutover",
					amount: "Amount"
				},
				preCutoverBadge: "Pre-Cutover",
				billableBadge: "Billable"
			},
			openingBalances: {
				heading: "Opening Balance Review & Safe Ledger Import",
				subtitle: "Explicitly initializes Phase 2 customer opening dues/advances into the Phase 6 ledger while checking for pre-cutover delivery overlap.",
				importSuccess: "Imported {{initialized}} opening balance(s) into the ledger ({{skipped}} skipped).",
				importError: "Unable to initialize opening balances.",
				loading: "Reviewing opening balances",
				loadError: "Unable to load opening balance review.",
				pendingDues: "Pending Dues",
				pendingAdvances: "Pending Advances",
				customersCount: "{{count}} customers",
				alreadyImported: "Already Imported",
				preCutoverOverlaps: "Pre-Cutover Overlaps",
				confirmCheckbox: "I have reviewed the opening balance list and pre-cutover cutoffs ({{convention}}) and confirm importing pending balances into the ledger.",
				importing: "Importing...",
				initializeButton: "Initialize Opening Balances",
				table: {
					customer: "Customer",
					type: "Type",
					amount: "Amount",
					asOfDate: "As Of Date",
					status: "Status"
				},
				types: {
					DUE: "Due",
					ADVANCE: "Advance",
					NONE: "None"
				},
				statusImported: "Imported ({{entry}})",
				statusDoneFallback: "Done",
				statusPendingOverlap: "Pending · {{count}} pre-cutover",
				statusPendingImport: "Pending Import"
			},
			reconciliation: {
				heading: "Financial Invariant & Reconciliation Check",
				subtitle: "Read-only audit comparing customer ledgers, invoices, allocations, refunds, and locked deliveries.",
				rerunButton: "Re-run Check",
				loading: "Running financial invariant checks",
				loadError: "Unable to run financial reconciliation check.",
				healthy: "All financial invariants passed cleanly.",
				unhealthy: "{{errors}} error(s) and {{warnings}} warning(s) detected.",
				checkedSummary: "Checked {{customers}} customers · {{invoices}} invoices · {{payments}} payments · {{deliveries}} locked deliveries"
			}
		}
	}
};
// src/i18n/locales/en-IN/nav.ts
var navEn = {
	admin: {
		overview: "Overview",
		overviewShort: "Overview",
		shops: "Milk Shops",
		shopsShort: "Shops",
		plans: "Plans",
		plansShort: "Plans",
		subscriptions: "Subscriptions",
		subscriptionsShort: "Billing",
		settings: "Platform Settings",
		settingsShort: "Settings"
	},
	shop: {
		overview: "Overview",
		overviewShort: "Home",
		customers: "Customers",
		customersShort: "Customers",
		employees: "Employees",
		employeesShort: "Employees",
		routes: "Delivery Routes",
		routesShort: "Routes",
		products: "Products & Rates",
		productsShort: "Products",
		subscriptions: "Subscriptions",
		subscriptionsShort: "Plans",
		requirements: "Daily Forecast",
		requirementsShort: "Forecast",
		deliveries: "Deliveries",
		deliveriesShort: "Deliveries",
		pickups: "Store Pickups",
		pickupsShort: "Pickups",
		pos: "Walk-in POS",
		posShort: "POS",
		calendar: "Operations Calendar",
		calendarShort: "Calendar",
		holidays: "Shop Holidays",
		holidaysShort: "Holidays",
		billing: "Monthly Bills",
		billingShort: "Bills",
		payments: "Payments",
		paymentsShort: "Payments",
		expenses: "Expenses",
		expensesShort: "Expenses",
		reports: "Reports",
		reportsShort: "Reports",
		subscription: "Subscription",
		subscriptionShort: "Plan",
		settings: "Shop Settings",
		settingsShort: "Settings",
		more: "More",
		moreShort: "More",
		operations: "Operations",
		operationsShort: "Operations",
		deliverySingle: "Delivery",
		pickupSingle: "Pickup",
		posSingle: "POS"
	},
	employee: {
		home: "My Route & Customers",
		homeShort: "Home",
		deliveries: "Daily Sheet",
		deliveriesShort: "Deliveries",
		pickups: "Store Pickup",
		pickupsShort: "Pickups",
		pos: "Walk-in POS",
		posShort: "POS",
		profile: "My Profile",
		profileShort: "Profile"
	},
	customer: {
		home: "Home",
		myMilk: "My Milk",
		calendar: "Calendar",
		bills: "Bills",
		profile: "Profile"
	}
};
// src/i18n/locales/en-IN/pwa.ts
var pwaEn = {
	banners: {
		offlineLead: "You are offline.",
		offlineDetail: "Delivery updates, payments, and bills require an active internet connection and will not save while offline.",
		backOnline: "Back online — your connection has been restored.",
		connectingLead: "Connecting to DailyDoodh…",
		connectingDetail: "The server is waking up; this can take a few seconds.",
		updateReadyTitle: "App update ready",
		updateDeferred: "Waiting for active save to finish before reloading.",
		updateReadyDetail: "Reload when convenient to get the latest DailyDoodh version.",
		savingInProgress: "Saving in progress...",
		updating: "Updating...",
		reloadToUpdate: "Reload to Update",
		dismissUpdateAria: "Dismiss update notification"
	},
	install: {
		bannerAria: "Install DailyDoodh App",
		title: "Install DailyDoodh",
		menuTitle: "Install DailyDoodh App",
		iosMenuSubtitle: "Add to iPhone Home Screen via Safari",
		androidMenuSubtitle: "Quick launch from your home screen",
		iosBannerSubtitle: "Add to your iPhone Home Screen for fast full-screen access.",
		androidBannerSubtitle: "Install on your home screen for faster daily deliveries & billing.",
		notNow: "Not now",
		howToInstall: "How to Install",
		installApp: "Install App",
		installShort: "Install",
		iosModalTitle: "Install DailyDoodh on iPhone",
		iosModalSubtitle: "Add to your Home Screen via Safari",
		closeInstructionsAria: "Close install instructions",
		iosStep1Title: "Tap the Share button in Safari",
		iosStep1BeforeIcon: "Look for",
		iosStep1AfterIcon: "in the bottom or top Safari bar.",
		iosStep2Title: "Choose “Add to Home Screen”",
		iosStep2BeforeIcon: "Scroll down and tap",
		iosStep2AfterIcon: "Add to Home Screen.",
		iosStep3Title: "Tap “Add” to finish",
		iosStep3Body: "DailyDoodh will open in full-screen standalone mode right from your Home Screen.",
		dontShow7Days: "Don't show again for 7 days",
		gotIt: "Got it"
	},
	router: {
		loadingWorkspace: "Loading your workspace...",
		loadingTakingLongTitle: "Taking longer than expected",
		loadingTakingLongBody: "The server may be waking up or your connection is slow. You can wait or reload.",
		chunkUpdateTitle: "App update available",
		pageErrorTitle: "Unable to open this page",
		chunkUpdateBody: "A newer version of DailyDoodh was deployed. Please reload to continue.",
		pageErrorBody: "Something went wrong while loading this screen. Please retry or reload.",
		reloadApp: "Reload App",
		tryAgain: "Try Again"
	},
	native: { pressBackAgainToExit: "Press back again to exit" },
	nativeDocs: {
		pdfReadyTitle: "PDF ready on your phone",
		pdfReadyBody: "Choose View / Share to open this PDF in a viewer app or send it via WhatsApp, or tap Save to keep a copy on your device.",
		openInViewer: "View in PDF App",
		shareOrOpen: "View / Share",
		shareDocument: "Share Document",
		shareQr: "Share QR",
		opening: "Opening...",
		save: "Save",
		saveToDevice: "Save to Device",
		savedTo: "Saved to {{location}}",
		sharedFallback: "Opened device options to save or view this document.",
		noViewerOrShare: "No compatible PDF viewer or share option was found on this device. Try Save to keep a copy."
	},
	nativeWhatsApp: {
		unavailableFallback: "WhatsApp is not available on this device. Copy the message or use Share PDF instead.",
		invalidRecipient: "The customer WhatsApp number or message could not be validated."
	},
	nativeUpi: {
		unavailable: "No compatible UPI app was found on this device. Copy the UPI ID above to pay manually.",
		invalidConfig: "This shop UPI link is invalid and cannot be opened safely.",
		returnedUnverified: "Payment is not verified automatically. Your shop confirms receipt before updating your balance."
	}
};
// src/i18n/locales/en-IN/shop.ts
var shopEn = {
	catalog: {
		products: {
			title: "Products & Rate Cards",
			headerTitle: "Shop Milk & Dairy Catalog",
			headerSubtitle: "Configure products in exact base units and manage effective-dated standard rates without overwriting history.",
			addProduct: "Add Product",
			searchPlaceholder: "Search name or code (PRD-0001)...",
			filterCategoryAria: "Filter by category",
			allCategories: "All Categories",
			filterSalesChannelAria: "Filter by sales channel",
			allSalesChannels: "All Sales Channels",
			filterStatusAria: "Filter by status",
			allStatuses: "All Statuses",
			salesChannels: {
				SHARED: "Subscriptions & POS",
				SUBSCRIPTION_ONLY: "Subscriptions Only",
				POS_ONLY: "Walk-in POS Only"
			},
			salesChannelHints: {
				SHARED: "Available for both recurring customer subscriptions and walk-in POS counter billing.",
				SUBSCRIPTION_ONLY: "Used for recurring customer subscriptions only; excluded from POS counter catalog.",
				POS_ONLY: "Available for walk-in POS counter billing only; excluded from new subscriptions."
			},
			categories: {
				MILK: "Milk",
				CURD: "Curd",
				PANEER: "Paneer",
				GHEE: "Ghee",
				BUTTERMILK: "Buttermilk",
				OTHER: "Other"
			},
			formCategories: {
				MILK: "Milk",
				CURD: "Curd / Dahi",
				PANEER: "Paneer",
				GHEE: "Ghee",
				BUTTERMILK: "Buttermilk / Chaas",
				OTHER: "Other Dairy"
			},
			baseUnits: {
				ML: "Liquid (Millilitres / Litre)",
				GRAM: "Weight (Grams / Kg)",
				PACKET: "Count (Packet)",
				PIECE: "Count (Piece)"
			},
			displayUnits: {
				LITRE: "Litre",
				ML: "Millilitre (ml)",
				KG: "Kilogram (kg)",
				GRAM: "Gram (g)",
				PIECE: "Piece",
				PACKET: "Packet"
			},
			loading: "Loading shop products",
			loadError: "Unable to load products.",
			emptyTitle: "No dairy products configured",
			emptyDescription: "Add your milk and dairy products (e.g., Cow Milk, Buffalo Milk, Paneer) and configure their standard rates to begin setting up customer subscriptions.",
			addFirstProduct: "Add First Product",
			table: {
				product: "Product",
				category: "Category",
				salesChannel: "Sales Channel",
				currentRate: "Current Rate",
				pricingUnit: "Pricing Unit",
				minStep: "Min / Step",
				subscriptions: "Subscriptions",
				status: "Status",
				actions: "Actions",
				noRate: "No rate",
				notSet: "Not Set",
				nextRate: "Next: {{rate}} ({{date}})",
				perUnit: "Per {{unit}}",
				activeSubs: "{{count}} active",
				pausedSubsSuffix: " · {{count}} paused",
				ratesButton: "Rates",
				ratesHistoryButton: "Rates & History",
				deactivate: "Deactivate",
				reactivate: "Reactivate"
			},
			form: {
				editTitle: "Edit {{code}}",
				addTitle: "Add Dairy Product",
				subtitle: "Quantities are stored in exact integer base units",
				nameLabel: "Product Name *",
				namePlaceholder: "e.g., Cow Milk, Buffalo Milk, Fresh Paneer",
				categoryLabel: "Category *",
				baseUnitLabel: "Base Measurement Unit *",
				baseUnitLocked: "Locked after price or subscription history exists.",
				displayUnitLabel: "Display Unit *",
				pricingUnitLabel: "Pricing Unit",
				perUnit: "Per {{unit}}",
				minQuantityLabel: "Minimum Quantity ({{unit}}) *",
				stepQuantityLabel: "Quantity Increment ({{unit}}) *",
				placeholderLitre: "e.g., 0.5",
				placeholderStepLitre: "e.g., 0.25",
				placeholderOther: "e.g., 250",
				descriptionLabel: "Description (Optional)",
				descriptionPlaceholder: "e.g., Farm-fresh pure cow milk delivered chilled",
				salesChannelLabel: "Product Availability Channel *",
				existingSubscriptionsSafeNote: "Existing recurring subscriptions on this product continue running uninterrupted; only new subscriptions are restricted.",
				initialRateTitle: "Optional Initial Standard Rate (₹ per {{unit}})",
				rateInrLabel: "Rate (₹)",
				rateInrPlaceholder: "e.g., 60",
				effectiveFromLabel: "Effective From",
				updateReasonLabel: "Update Reason (Optional)",
				rateNoteLabel: "Rate Note (Optional)",
				updateReasonPlaceholder: "e.g., Adjusted minimum order step",
				rateNotePlaceholder: "e.g., Opening standard dairy rate",
				minQtyErrorPrefix: "Minimum quantity: {{error}}",
				stepQtyErrorPrefix: "Quantity increment: {{error}}",
				initialRateErrorPrefix: "Initial rate: {{error}}",
				advancedOptionsToggle: "Advanced unit rules, channels & notes ({{unit}} · min {{min}} · step {{step}})",
				saveError: "Unable to save product.",
				saveChanges: "Save Changes",
				createProduct: "Create Product"
			},
			priceModal: {
				title: "Rate Card & Price History · {{name}}",
				subtitle: "{{code}} · Priced per {{unit}}",
				currentRateHeading: "Current Standard Rate (Today IST)",
				notConfigured: "Not Configured",
				effectiveFrom: "Effective from {{date}}",
				untilExclusive: "Until {{date}} (excl.)",
				formHeading: "Set Current or Schedule Future Rate",
				ratePerLabel: "Rate (₹ per {{unit}}) *",
				ratePlaceholder: "e.g., 65 or 62.50",
				effectiveDateLabel: "Effective From Date *",
				changeReasonLabel: "Change Reason",
				changeReasonPlaceholder: "e.g., Seasonal dairy rate revision",
				historyNotice: "Historical rates are never overwritten. Existing standard-rate subscriptions automatically resolve the rate applicable on each scheduled delivery date.",
				savingRate: "Saving Rate...",
				scheduleFutureRate: "Schedule Future Rate",
				saveEffectiveRate: "Save Effective Rate",
				historyHeading: "Complete Price History",
				loadingHistory: "Loading rate history",
				emptyHistory: "No rates configured for this product yet.",
				fromOnwards: "From {{date}} onwards",
				fromUntil: "From {{date}} until {{endDate}} (excl.)",
				notePrefix: "Note: {{reason}}",
				cancelledPrefix: "Cancelled: {{reason}}",
				cancellationReasonPlaceholder: "Cancellation reason",
				keep: "Keep",
				confirmCancel: "Confirm Cancel",
				cancelScheduled: "Cancel Scheduled",
				saveError: "Unable to save new rate.",
				cancelError: "Unable to cancel scheduled rate.",
				periodCategories: {
					CURRENT: "CURRENT",
					SCHEDULED: "SCHEDULED",
					PAST: "PAST",
					CANCELLED: "CANCELLED"
				}
			},
			statusModal: {
				deactivateTitle: "Deactivate {{name}}",
				reactivateTitle: "Reactivate {{name}}",
				affectedSubs_one: "{{count}} Customer Subscription Uses This Product",
				affectedSubs_other: "{{count}} Customer Subscriptions Use This Product",
				affectedSummary: "{{active}} active · {{paused}} paused. Normal deactivation is blocked until affected subscriptions are stopped cleanly from an effective date.",
				confirmStopAffected: "Confirm stopping all {{count}} active/paused subscriptions from the effective date below (preserves all history).",
				noAffectedInfo: "No active or paused customer subscriptions use this product. Price and subscription history will remain preserved.",
				effectiveDateLabel: "Effective Date *",
				reactivateInfoPrefix: "Reactivating makes {{name}} available for new subscriptions again. Previously stopped customer subscriptions will remain ",
				reactivateInfoStatus: "STOPPED",
				reactivateInfoSuffix: " and will never restart automatically.",
				reasonLabel: "Reason",
				defaultDeactivateReason: "Product discontinued or temporarily unavailable",
				defaultReactivateReason: "Product resumed",
				updating: "Updating...",
				stopAndDeactivate: "Stop Subscriptions & Deactivate",
				deactivateProduct: "Deactivate Product",
				reactivateProduct: "Reactivate Product",
				error: "Unable to update product status."
			}
		},
		routes: {
			title: "Delivery Routes",
			headerTitle: "Logical Delivery Routes & Stop Ordering",
			headerSubtitle: "Group customers by colony or society and organize door-to-door delivery sequence.",
			filterAria: "Filter routes by status",
			allRoutes: "All Routes",
			addRoute: "Add Route",
			loading: "Loading routes",
			emptyTitle: "No delivery routes yet",
			emptyDescription: "Create routes such as Royal Homes Route or Lake View Colony Route to organize customers and delivery order.",
			createRoute: "Create Route",
			assignedStaff: "Assigned Staff:",
			unassigned: "Unassigned",
			customersOnRoute: "Customers on Route:",
			customersAndOrder: "Customers & Order",
			deactivate: "Deactivate",
			activate: "Activate",
			savedSuccess: "Delivery route saved.",
			saveError: "Unable to save delivery route.",
			statusUpdateSuccess: "Route {{name}} is now {{status}}.",
			statusUpdateError: "Unable to update route status.",
			reorderSuccess_one: "Saved stop sequence for {{count}} customer.",
			reorderSuccess_other: "Saved stop sequence for {{count}} customers.",
			reorderError: "Unable to save delivery sequence.",
			loadCustomersError: "Unable to load route customers.",
			formModal: {
				editTitle: "Edit Delivery Route",
				createTitle: "Create Delivery Route",
				routeNameLabel: "Route Name *",
				routeNamePlaceholder: "e.g. Royal Homes Route",
				localityLabel: "Locality / Area *",
				localityPlaceholder: "e.g. Royal Homes Colony",
				assignedEmployeeLabel: "Assigned Delivery Employee (Optional)",
				descriptionLabel: "Description (Optional)",
				saveRoute: "Save Route"
			},
			confirmDeactivateModal: {
				title: "Confirm Route Deactivation",
				bodyBefore: " currently has ",
				bodyMid: " assigned customer(s). Deactivating this route will remove them from the route (customers remain active and their history is preserved).",
				unassignAndDeactivate: "Unassign & Deactivate Route"
			},
			sequenceModal: {
				title: "{{name}} · Delivery Order",
				subtitle_one: "{{count}} customer on this route",
				subtitle_other: "{{count}} customers on this route",
				empty: "No customers are assigned to this route yet.",
				moveUpAria: "Move {{name}} up",
				moveDownAria: "Move {{name}} down",
				saveSequence: "Save Sequence"
			}
		}
	},
	customerRequests: {
		tabCustomers: "Customers",
		tabRequests: "Customer Requests",
		dashboardTitle: "{{count}} customer milk request(s) pending",
		dashboardSubtitle: "Review skips, quantity changes, extras, and vacations.",
		title: "Customer Milk Requests",
		pendingBadge: "{{count}} pending",
		policyButton: "Approval & Cutoff Policy",
		policyManualHint: "Manual approval active for all request types. Enable automatic policy when ready.",
		policyActiveHint: "Auto policy enabled · Morning cutoff: {{morning}} · Evening cutoff: {{evening}} (IST)",
		filterTypeLabel: "Filter by request type",
		filterShiftLabel: "Filter by shift",
		emptyTitle: "No customer requests found",
		emptyDesc: "Requests submitted by customers through the Customer Portal will appear here.",
		statuses: {
			ALL: "All",
			PENDING: "Pending",
			APPROVED: "Approved",
			APPLIED: "Applied",
			REJECTED: "Rejected",
			CANCELLED: "Cancelled"
		},
		types: {
			ALL: "All request types",
			SKIP_DELIVERY: "Skip milk",
			QUANTITY_OVERRIDE: "Temporary quantity change",
			EXTRA_MILK: "Extra milk",
			VACATION: "Vacation pause",
			VACATION_RESUME: "Early vacation resume",
			SUBSCRIPTION_CHANGE: "Subscription change"
		},
		shifts: {
			ALL: "All shifts",
			ALL_SHIFTS: "Both shifts",
			MORNING: "Morning",
			EVENING: "Evening"
		},
		labels: {
			currentQty: "Current",
			requestedQty: "Requested",
			extraQty: "Extra",
			priceImpact: "Est. price impact",
			customerNote: "Customer note",
			rejectionReason: "Rejection reason",
			lastApplyError: "Last apply error (still pending)"
		},
		badges: {
			autoApproved: "Auto-approved",
			afterCutoff: "After cutoff"
		},
		placeholders: { rejectReason: "Explain why this request cannot be accepted" },
		actions: {
			approve: "Approve & Apply",
			approveLate: "Approve Late Request",
			approving: "Applying…",
			reject: "Reject",
			confirmReject: "Confirm Reject"
		},
		messages: {
			approvedSuccess: "Request {{code}} approved and applied.",
			rejectedSuccess: "Request {{code}} rejected.",
			approveFailed: "Could not approve and apply this request.",
			rejectFailed: "Could not reject this request.",
			loadFailed: "Could not load customer requests.",
			lateBlocked: "Cutoff passed. Late manual approval is disabled in policy."
		},
		policy: {
			title: "Customer Request Approval & Cutoff Policy",
			subtitle: "Control which requests approve automatically before shift cutoffs (Asia/Kolkata).",
			enableAutoTitle: "Enable automatic approvals before cutoff",
			enableAutoDesc: "When off, every request requires manual Shop Owner approval. Turning this on applies only to new eligible requests submitted before cutoff.",
			cutoffSectionTitle: "Shift Cutoff Rules",
			cutoffTimezoneNote: "All cutoffs are evaluated server-side in Asia/Kolkata (IST) for every affected date.",
			morningCutoffLabel: "Morning shift cutoff",
			eveningCutoffLabel: "Evening shift cutoff",
			daysBeforeLabel: "Day",
			timeLabel: "Time (24h)",
			sameDay: "Same day",
			nDaysBefore: "{{count}}d before",
			applyToPickupLabel: "Apply these cutoff rules to Store Pickup and Hybrid schedules too",
			allowLateOverrideLabel: "Allow Shop Owner to manually approve eligible late requests after cutoff",
			rulesTitle: "Approval mode by request type",
			resetRecommendedBtn: "Load Recommended",
			modes: {
				AUTO_BEFORE_CUTOFF: "Auto before cutoff",
				MANUAL: "Manual approval"
			},
			rules: {
				SKIP_DELIVERY: "Skip milk (single date)",
				TEMP_QTY_DECREASE: "Temporary quantity decrease",
				TEMP_QTY_INCREASE: "Temporary quantity increase",
				EXTRA_MILK: "Extra milk request",
				VACATION: "Vacation pause",
				VACATION_RESUME: "Early vacation resume",
				SUBSCRIPTION_CHANGE: "Permanent subscription change",
				FULFILMENT_CHANGE: "Fulfilment method change"
			},
			saveBtn: "Save Policy",
			savedSuccess: "Approval policy saved.",
			saveError: "Could not save policy settings.",
			loadError: "Could not load policy settings."
		}
	},
	customers: {
		shifts: {
			MORNING: "Morning",
			EVENING: "Evening",
			BOTH: "Both Shifts"
		},
		balanceType: {
			DUE: "Due",
			ADVANCE: "Advance",
			NONE: "None"
		},
		list: {
			title: "Customers",
			readOnlyTitle: "Read-Only Mode ({{status}})",
			readOnlyBody: "You can search, view history, and export customer CSVs. Creating or modifying customers is disabled until your subscription is renewed.",
			directoryTitle: "Customer Directory",
			planCapacity: "Plan capacity:",
			slotsSummary: "active & paused ({{remaining}} slots left)",
			exportCsv: "Export CSV",
			importCsv: "Import CSV",
			addCustomer: "Add Customer",
			tabs: {
				ALL: "All",
				ACTIVE: "Active",
				PAUSED: "Paused",
				INACTIVE: "Inactive"
			},
			searchPlaceholder: "Search name, code, mobile, locality...",
			filterEmployeeAria: "Filter by employee",
			allEmployees: "All Employees",
			filterRouteAria: "Filter by route",
			allRoutes: "All Routes",
			filterLocalityAria: "Filter by locality",
			allLocalities: "All Localities",
			showUnassignedOnly: "Show Unassigned Customers Only",
			selectedCount: "{{count}} selected",
			bulkAssign: "Bulk Assign",
			clearSelection: "Clear",
			loading: "Loading customers",
			loadError: "Unable to load customers.",
			exportError: "Unable to export customers CSV.",
			reactivateLoadError: "Unable to load inactive customer record for reactivation.",
			statusUpdateSuccess: "{{name}} is now {{status}}.",
			statusUpdateError: "Unable to update customer status.",
			assignSuccess: "Customer assignment updated.",
			assignError: "Unable to assign customer.",
			bulkAssignSuccess_one: "Updated assignments for {{count}} customer.",
			bulkAssignSuccess_other: "Updated assignments for {{count}} customers.",
			bulkAssignError: "Bulk assignment failed.",
			emptyTitle: "No customers match your filters",
			emptyDescription: "Add your first milk customer manually or import an existing register CSV file.",
			table: {
				selectAllAria: "Select all on page",
				selectCustomerAria: "Select {{name}}",
				code: "Code",
				customer: "Customer",
				mobile: "Mobile",
				locality: "Locality",
				assignedEmployee: "Assigned Employee",
				route: "Route",
				status: "Status",
				actions: "Actions",
				openingLabel: "Opening: {{amount}} ({{type}})",
				unassigned: "Unassigned",
				viewTitle: "View customer",
				viewAria: "View {{name}}",
				callTitle: "Call customer",
				callAria: "Call {{name}}",
				whatsappTitle: "WhatsApp customer",
				whatsappAria: "WhatsApp {{name}}",
				editTitle: "Edit customer",
				assignTitle: "Assign employee / route",
				pauseTitle: "Pause customer",
				resumeTitle: "Resume customer",
				deactivateTitle: "Deactivate customer",
				reactivateTitle: "Reactivate customer"
			},
			card: {
				staffPrefix: "Staff:",
				assign: "Assign",
				pause: "Pause",
				resume: "Resume",
				reactivate: "Reactivate",
				deactivate: "Deactivate"
			},
			pagination: {
				summary: "Page {{page}} of {{totalPages}} ({{total}} customers)",
				previous: "Previous",
				next: "Next"
			},
			assignModal: {
				bulkTitle: "Bulk Assign ({{count}} Customers)",
				singleTitle: "Assign {{name}}",
				deliveryEmployee: "Delivery Employee",
				unassigned: "Unassigned",
				deliveryRoute: "Delivery Route",
				noRoute: "No Route",
				noteLabel: "Transfer / Assignment Note (Optional)",
				notePlaceholder: "e.g. Morning shift route coverage",
				saveAssignment: "Save Assignment"
			}
		},
		detail: {
			defaultTitle: "Customer Profile",
			backToCustomers: "Back to Customers",
			loading: "Loading customer profile",
			loadError: "Unable to load customer.",
			statusUpdateError: "Unable to update customer status.",
			inactiveBannerTitle: "Inactive Customer · Historical Records Preserved",
			deactivatedOn: "Deactivated on {{date}}",
			deactivationReason: " · Reason: {{reason}}",
			reactivateCustomer: "Reactivate Customer",
			vacationTodayTitle: "Customer On Vacation Today ({{start}} to {{end}}) · Regular status stays {{status}}",
			upcomingVacationTitle: "Upcoming Scheduled Vacation ({{start}} to {{end}})",
			expectedResumption: " · Expected resumption: {{date}}",
			manageVacations: "Manage Vacations & Changes",
			sinceLabel: "Since {{date}}",
			statement: "Statement",
			pause: "Pause",
			resume: "Resume",
			deactivate: "Deactivate",
			tabs: {
				overview: "Overview",
				"status-history": "Status History",
				"assignment-history": "Assignment History",
				"opening-balance-history": "Opening Balance History",
				subscriptions: "Milk Subscriptions",
				exceptions: "Vacations & Changes",
				deliveries: "Delivery History",
				billing: "Bills & Ledger"
			},
			overview: {
				contactTitle: "Contact & Delivery Address",
				primaryMobile: "Primary Mobile",
				whatsapp: "WhatsApp",
				alternateMobile: "Alternate Mobile",
				email: "Email",
				deliveryAddress: "Delivery Address",
				nearLandmark: "Near {{landmark}}",
				routeTitle: "Route, Staff & Opening Balance",
				assignedEmployee: "Assigned Employee",
				unassigned: "Unassigned",
				deliveryRoute: "Delivery Route",
				noRoute: "No route",
				preferredShiftSequence: "Preferred Shift & Sequence",
				stopNumber: " · Stop #{{seq}}",
				openingBalance: "Opening Balance",
				noneBalance: "None (₹0)",
				asOfDate: "As of {{date}}",
				lockedSuffix: " · Locked",
				deliveryInstructions: "Delivery Instructions",
				shopNotes: "Shop Notes"
			},
			statusHistory: {
				title: "Append-Only Status History",
				loading: "Loading status history",
				empty: "No status events.",
				createdAs: "Created as {{status}}",
				defaultReason: "Status updated",
				effective: "Effective: {{date}}"
			},
			assignmentHistory: {
				title: "Employee & Route Assignment History",
				loading: "Loading assignment history",
				empty: "No assignment changes recorded yet.",
				employeePrefix: "Employee:",
				routePrefix: "Route:",
				unassigned: "Unassigned",
				none: "None",
				effective: "Effective: {{date}}"
			},
			balanceHistory: {
				title: "Opening Balance Audit History",
				loading: "Loading balance history",
				empty: "No opening balance migration records.",
				defaultNotes: "Opening balance updated",
				asOf: "As of: {{date}}"
			}
		},
		form: {
			editTitle: "Edit Customer · {{code}}",
			addTitle: "Add Customer",
			slotsAvailable: "{{remaining}} of {{limit}} customer slots available",
			limitReachedTitle: "Customer plan limit reached",
			limitReachedBody: "All {{limit}} active/paused slots on your current plan are in use. Deactivate unused customers or upgrade your subscription before adding more.",
			essentialDetails: "Essential Details",
			customerNameLabel: "Customer Name *",
			customerNamePlaceholder: "e.g. Rajeshwar Rao",
			mobileLabel: "Mobile Number *",
			mobilePlaceholder: "9876543210",
			sameAsMobile: "WhatsApp is same as mobile",
			whatsappLabel: "WhatsApp Number",
			whatsappPlaceholder: "10-digit WhatsApp number",
			addressLabel: "Delivery Address *",
			addressPlaceholder: "House no., street, colony or society name",
			inactiveDuplicateTitle: "Matching Inactive Customer Found",
			inactiveDuplicateHint: "We recommend reactivating the existing record instead of creating a duplicate:",
			reactivateInstead: "Reactivate Instead",
			activeDuplicateTitle: "Possible Duplicate Active/Paused Customer",
			allowSharedMobile: "Confirm this is a separate household customer sharing the same family mobile number",
			optionalContactToggle: "Flat, Locality, City & Alternate Contact (Optional)",
			flatLabel: "Flat / House No.",
			flatPlaceholder: "e.g. A-204",
			buildingLabel: "Building / Apartment Name",
			buildingPlaceholder: "e.g. Royal Homes",
			localityLabel: "Locality / Colony",
			localityPlaceholder: "e.g. Lake View Colony",
			landmarkLabel: "Landmark",
			landmarkPlaceholder: "Near Ganesh Mandir",
			addressLine2Label: "Address Line 2",
			cityLabel: "City",
			stateLabel: "State",
			postalCodeLabel: "Postal Code",
			alternateMobileLabel: "Alternate Mobile",
			emailLabel: "Email",
			assignmentToggle: "Shift, Employee, Route & Delivery Instructions",
			preferredShiftLabel: "Preferred Shift",
			customerSinceLabel: "Customer Since",
			assignedEmployeeLabel: "Assigned Delivery Employee",
			unassignedOption: "Unassigned",
			deliveryRouteLabel: "Delivery Route",
			noRouteOption: "No Route",
			stopSequenceLabel: "Stop Sequence (Optional)",
			stopSequencePlaceholder: "e.g. 1",
			deliveryInstructionsLabel: "Delivery Instructions",
			deliveryInstructionsPlaceholder: "e.g. Hang milk bag on main gate hook",
			internalNotesLabel: "Internal Shop Notes",
			openingBalanceToggle: "Opening Register Balance (Optional Migration)",
			openingBalanceLocked: "This opening balance has already been consumed by the billing ledger and is locked for direct editing.",
			balanceTypeLabel: "Balance Type",
			balanceNoneOption: "No Opening Balance",
			balanceDueOption: "Previous Due (Customer Owes)",
			balanceAdvanceOption: "Advance Paid (Credit)",
			amountInrLabel: "Amount (₹)",
			asOfDateLabel: "As Of Date",
			balanceNotesLabel: "Register / Migration Reference Notes",
			balanceNotesPlaceholder: "e.g. Oct register page 14 balance",
			saveAndAddAnother: "Save & Add Another",
			saveChanges: "Save Changes",
			saveCustomer: "Save Customer",
			savedAddAnotherSuccess: "Saved {{name}} ({{code}}). Ready for next customer.",
			validation: {
				invalidOpeningBalance: "Enter a valid opening balance amount greater than ₹0 for Due or Advance.",
				invalidSequence: "Delivery sequence must be a positive whole number.",
				nameTooShort: "Customer name must be at least 2 characters.",
				invalidMobile: "Enter a valid 10-digit Indian mobile number.",
				invalidWhatsapp: "Enter a valid 10-digit Indian WhatsApp number.",
				addressRequired: "Delivery address is required.",
				saveError: "Unable to save customer."
			}
		},
		csvImport: {
			title: "Import Customers from CSV",
			subtitle: "Maximum 2 MB · Up to 500 rows per batch",
			step1Title: "Step 1 · Download Template",
			step1Description: "Required columns: customer_name, mobile, address. Optional employee_code, route_code & opening balance supported.",
			downloadTemplate: "Download CSV Template",
			step2Title: "Step 2 · Choose CSV File",
			selectedFile: "Selected: {{fileName}}",
			selectPrompt: "Select a .csv file to validate before importing.",
			validating: "Validating...",
			selectFileButton: "Select CSV File",
			totalRows: "Total Rows",
			valid: "Valid",
			invalid: "Invalid",
			possibleDupes: "Possible Dupes",
			inactiveMatches: "Inactive Matches",
			capacitySummary: "Capacity Required: {{required}} · Available Plan Capacity: {{available}} (of {{limit}})",
			capacityExceeded: "Selected valid rows exceed available subscription capacity. Upgrade your plan or reduce the CSV rows.",
			capacityInfo: "Inactive customer matches are never auto-reactivated during import. Existing active matches are skipped unless explicitly confirmed as shared family mobiles below.",
			table: {
				row: "Row",
				customer: "Customer",
				mobile: "Mobile",
				result: "Result",
				notes: "Notes"
			},
			categories: {
				VALID: "VALID",
				INVALID: "INVALID",
				DUPLICATE_IN_FILE: "DUPLICATE",
				EXISTING_ACTIVE: "EXISTS",
				EXISTING_INACTIVE: "INACTIVE MATCH"
			},
			importSharedMobile: "Import as shared family mobile",
			importing: "Importing...",
			importButton_one: "Import {{count}} Customer",
			importButton_other: "Import {{count}} Customers",
			completeTitle: "Import Complete",
			completeStats: "Imported: {{imported}} · Skipped: {{skipped}} · Failed: {{failed}}",
			codesPrefix: "Codes: {{codes}}",
			codesMore: " +{{count}} more",
			rowSkipped: "Row {{row}} skipped: {{reason}}",
			rowFailed: "Row {{row}} failed: {{reason}}",
			errors: {
				previewFailed: "Unable to parse and preview CSV file.",
				commitFailed: "CSV import commit failed.",
				fileTooLarge: "CSV file exceeds the maximum 2 MB limit.",
				invalidFileType: "Please select a valid .csv text file.",
				readFailed: "Unable to read selected file.",
				templateFailed: "Unable to download CSV template."
			}
		},
		deactivate: {
			title: "Deactivate Customer",
			currentStatus: "Current Status:",
			effectiveDate: " · Effective Date (IST):",
			warningTitle: "Future milk deliveries will stop immediately for this customer.",
			preserveInfo: "All historical records, assignment history, and opening balances will remain preserved, and 1 customer subscription slot will be released.",
			reasonLabel: "Reason for Deactivation",
			reasons: {
				relocated: "Relocated",
				stoppedMilk: "Stopped purchasing milk",
				changedSupplier: "Changed milk supplier",
				discontinued: "Service discontinued",
				other: "Other"
			},
			optionalDetailsLabel: "Optional Details",
			optionalDetailsPlaceholder: "Enter reason",
			deactivating: "Deactivating...",
			confirmDeactivate: "Confirm Deactivate",
			error: "Unable to deactivate customer."
		},
		reactivate: {
			title: "Reactivate {{code}}",
			subtitle: "Preserves original customer ID, history & opening balance",
			noSlotsAvailable: "No customer slots available ({{used}} / {{limit}} used). Upgrade your subscription or deactivate another customer before reactivating.",
			slotUsageNotice: "Reactivating uses 1 customer slot ({{remaining}} of {{limit}} slots remaining).",
			preservedOpeningBalance: "Preserved Opening Balance:",
			existingSubscriptionsTitle: "Existing Subscriptions ({{active}} active · {{paused}} paused · {{stopped}} stopped)",
			stoppedNotice: "Stopped subscriptions remain permanently stopped and will not auto-restart.",
			decisionPrompt_one: "Confirm action for {{count}} active subscription *",
			decisionPrompt_other: "Confirm action for {{count}} active subscriptions *",
			confirmRestartTitle: "Confirm Restart Milk Delivery from Today",
			confirmRestartHint: "Active subscriptions resume in daily requirements from today (past inactive days stay unscheduled).",
			pauseOnReactivateTitle: "Pause Active Subscriptions on Reactivation",
			pauseOnReactivateHint: "Reactivate customer profile only and pause all active subscriptions so no milk is scheduled yet.",
			mobileLabel: "Mobile Number *",
			whatsappLabel: "WhatsApp Number",
			addressLabel: "Current Delivery Address *",
			localityLabel: "Locality",
			assignEmployeeLabel: "Assign Active Employee",
			unassigned: "Unassigned",
			deliveryRouteLabel: "Delivery Route",
			noRoute: "No Route",
			noteLabel: "Reactivation Note",
			defaultReason: "Customer resumed milk service",
			reactivating: "Reactivating...",
			reactivateButton: "Reactivate Customer",
			validationDecisionRequired: "Select whether active subscriptions should restart from today or be paused on reactivation.",
			error: "Unable to reactivate customer."
		},
		onboarding: {
			successTitle: "Customer Added Successfully",
			activeWithSubBadge: "Active · {{count}} Milk Subscription(s)",
			customerOnlyBadge: "Customer Profile Saved (No Subscription)",
			summaryHeading: "Milk Subscription Summary",
			estimatedDailyTotal: "Est. {{amount}} / day",
			perShiftAmount: "{{amount}} / shift",
			ratePending: "Rate pending setup",
			addAnotherBtn: "Add Another Customer",
			viewCustomerBtn: "View Customer",
			customerOnlyModeTitle: "Customer-Only Onboarding",
			pickupGatedHint: "Store pickup subscriptions are currently disabled by platform settings.",
			posOnlyHint: "Your shop plan is configured for Counter POS. Save the customer profile now; walk-in sales will be linked in POS.",
			noSubModulesHint: "No subscription fulfilment modules are active right now. Save the customer profile now and start a subscription later.",
			subscriptionToggleTitle: "Daily Milk Subscription (Optional)",
			subscriptionToggleSubtitle: "Start a daily milk plan right away, or turn off to add customer details only.",
			subIncludedLabel: "Include Milk Plan",
			subSkippedLabel: "Customer Only",
			noProductsTitle: "No active milk products available yet",
			noProductsBody: "Add an active milk product with a rate first, or save this customer profile now and set up milk delivery later.",
			addProductLink: "Go to Products",
			saveCustomerOnlyBtn: "Save Customer Only",
			productLabel: "Milk Product *",
			quantityPerShiftLabel: "Quantity Per Shift ({{unit}}) *",
			shiftLabel: "Delivery Shift *",
			startDateLabel: "Start Date *",
			fulfilmentLabel: "Fulfilment Method",
			perShiftVsDailyBoth: "{{perShift}} per shift · Total daily: {{dailyTotal}} (Morning + Evening)",
			perShiftSingleSummary: "{{qty}} daily in {{shift}} shift",
			perShiftChargeBreakdown: "Per-shift charge: {{perShiftAmount}} (charged twice daily for Morning + Evening)",
			defaultFrequencyHint: "Default schedule: Daily delivery at standard shop rate.",
			deliveryAssignmentHeading: "Delivery Employee & Route (Optional)",
			noEmployeesHint: "No active delivery employees yet. You can still save now and assign later.",
			addEmployeesLink: "Manage Employees",
			scheduleAdvancedToggle: "Alternate-Day, Custom Schedule, Hybrid & Custom Pricing",
			endDateLabel: "End Date (Optional)",
			customRateRupeesLabel: "Custom Customer Rate (₹ per unit)",
			hybridScheduleTitle: "Hybrid Delivery & Store Pickup Schedule",
			subscriptionNotesLabel: "Subscription Notes (Optional)",
			moreProductsToggle: "Add Multiple Milk Products / Subscriptions",
			additionalLineLabel: "Additional Product #{{index}}",
			removeLineBtn: "Remove",
			addAnotherProductBtn: "Add Another Milk Product"
		},
		portalAccess: {
			title: "Customer App Access",
			subtitle: "Enable secure customer portal login for this account.",
			loading: "Loading portal access status...",
			rolloutDisabledNotice: "Customer portal login is currently disabled at the platform level (ENABLE_CUSTOMER_PORTAL=false).",
			moduleIneligibleNotice: "This shop needs an active Delivery or Store Pickup entitlement to enable customer logins.",
			suspendedReasonLabel: "Suspension reason: {{reason}}",
			dataPreservedNote: "Disabling or suspending login keeps all customer records, subscriptions, deliveries, and invoices intact.",
			status: {
				NOT_ENABLED: "Not Enabled",
				ACTIVATION_PENDING: "Activation Pending",
				ACTIVE: "Active",
				SUSPENDED: "Suspended"
			},
			fields: {
				shopCode: "Shop Code",
				loginMobile: "Login Mobile",
				activatedAt: "Activated On",
				lastLogin: "Last Login"
			},
			actions: {
				enable: "Enable Customer Login",
				enabling: "Enabling...",
				resetPassword: "Reset Password",
				resetting: "Resetting...",
				suspend: "Suspend Access",
				suspending: "Suspending...",
				reactivate: "Reactivate Access",
				reactivating: "Reactivating..."
			},
			suspendModal: {
				title: "Suspend Customer Login",
				description: "Suspend portal login for {{name}}? Their milk subscriptions and billing history will not be affected.",
				reasonLabel: "Reason (Optional)",
				reasonPlaceholder: "e.g. Requested by customer",
				confirm: "Suspend Login"
			},
			credentialsModal: {
				title: "Customer Login Enabled",
				resetTitle: "Temporary Password Reset",
				oneTimeWarning: "This temporary password is shown only once and is not stored. Share it securely with the customer. They must set a new password on first login.",
				tempPasswordLabel: "Temporary Password",
				copyInstructions: "Copy Login Instructions",
				copied: "Copied"
			},
			shareTemplate: "Hello! Your {{shopName}} customer login is ready.\nLogin URL: {{loginUrl}}\nShop Code: {{shopCode}}\nMobile: {{mobile}}\nTemporary Password: {{password}}\nYou will be asked to set a new password on first sign in.",
			errors: {
				enableFailed: "Unable to enable customer login.",
				resetFailed: "Unable to reset customer password.",
				suspendFailed: "Unable to suspend customer login.",
				reactivateFailed: "Unable to reactivate customer login."
			}
		}
	},
	dashboard: {
		pageTitleFallback: "Shop Overview",
		loadingLabel: "Loading shop dashboard",
		loadError: "Unable to load shop dashboard.",
		alerts: {
			shopSuspended: "Shop Suspended",
			expiredReadOnly: "Subscription Expired — Read-Only & Export Access",
			gracePeriodActive: "Grace Period Active ({{days}} days left)",
			renewalApproaching: "Renewal Approaching ({{days}} days left)",
			viewSubscription: "View Subscription",
			operationalAlertsAria: "Operational Alerts",
			resolveOrView: "Resolve / View"
		},
		header: {
			ownerPlanSummary: "Owner: {{owner}} · Plan:",
			perMonthSuffix: "/mo",
			addCustomer: "Add Customer"
		},
		stats: {
			activeCustomers: "Active Customers",
			activeCustomersSub: "{{paused}} paused · {{inactive}} inactive · {{total}} total",
			unassignedActive: "Unassigned Active Customers",
			unassignedActiveSub: "Active customers awaiting employee assignment",
			deliveryEmployees: "Delivery Employees",
			deliveryEmployeesSub: "{{inactive}} inactive · {{total}} total staff",
			activeRoutes: "Active Delivery Routes",
			activeRoutesSub: "{{days}}d left · ends {{date}}"
		},
		capacity: {
			customerCapacity: "Customer Subscription Capacity",
			customerCapacityHintPrefix: "Active + Paused customers count toward limit · ",
			employeeCapacity: "Delivery Employee Capacity",
			employeeCapacityHintPrefix: "Active delivery staff only · ",
			slotsAvailable: "{{count}} slots available"
		},
		finance: {
			heading: "Financial Overview ({{month}})",
			subtitle: "Customer receivables, advance credits, month collections, expenses & current unbilled deliveries.",
			paymentsBtn: "Payments",
			monthlyBillsBtn: "Monthly Bills",
			customerDues: "Customer Dues",
			customerDuesSub: "{{count}} customers · {{overdue}} overdue",
			advanceCredits: "Advance Credits",
			advanceCreditsSub: "{{count}} customers with credit",
			monthBilled: "Month Billed",
			monthBilledSub: "{{count}} posted bills",
			monthCollected: "Month Collected",
			cashLabel: "Cash",
			upiLabel: "UPI",
			chequeLabel: "Cheque",
			monthExpenses: "Month Expenses",
			netCashLabel: "Net Cash: {{amount}}",
			unbilledDelivered: "Unbilled Delivered",
			unbilledDeliveredSub: "{{count}} items this month",
			unmigratedOpeningBanner: "{{count}} customer(s) have unmigrated opening balances ready to review and import.",
			reviewOpeningBalances: "Review Opening Balances"
		},
		deliveries: {
			heading: "Today's Delivery Progress",
			subtitlePrefix: "Actual daily delivery sheet for ",
			subtitleSuffix: " (generate, track exceptions, or mark delivered).",
			openSheetBtn: "Open Delivery Sheet",
			openPickupsBtn: "Open Pickup Queue",
			todayStops: "Today's Stops",
			todayStopsSub: "{{pending}} pending · {{partial}} partial",
			completedAndExceptions: "Completed & Exceptions",
			completedAndExceptionsSub: "{{count}} with skip/exception",
			actualDeliveredValue: "Actual Delivered Value",
			expectedPrefix: "Expected: {{amount}}",
			sheetAlerts: "Sheet Alerts",
			sheetAlertsSub: "{{unassigned}} unassigned pending · {{unresolved}} missing rates",
			pickupQueueHeading: "Today's Store Pickup Progress",
			pickupScheduledCard: "Scheduled Pickups",
			pickupScheduledSub: "{{stops}} pickup stops",
			pickupCollectedCard: "Collected & Partial",
			pickupCollectedSub: "{{partial}} partial · {{pending}} pending",
			pickupNotCollectedCard: "Not Collected & Cancelled",
			pickupNotCollectedSub: "{{cancelled}} cancelled",
			pickupValueCard: "Pickup Supply Value",
			pickupValueSub: "Expected: {{amount}}",
			combinedSupplyValueTitle: "Today's Combined Milk Supply Value",
			combinedSupplyValueSub: "Home Delivery {{home}} · Store Pickup {{pickup}} (distinct from collected payments)",
			supplyValueVsPaymentsNote: "Milk supply value tracks delivered/collected items, separate from cash/UPI collected payments.",
			quantitiesSummaryHeading: "Product-Wise Today's Supply Quantities",
			quantitiesSummarySub: "Scheduled vs actual delivered/collected quantities. Extra quantities are already included in actuals.",
			noProductTotalsToday: "No delivery or pickup sheet items recorded for today yet.",
			colProduct: "Product",
			colScheduled: "Scheduled",
			colActual: "Actual Delivered / Collected",
			colExtraIncluded: "Extra Included",
			colExceptionsCancelled: "Not Delivered / Cancelled",
			colSupplyValue: "Supply Value",
			homeShort: "Home",
			pickupShort: "Pickup",
			extraIncludedTag: "Included in actual",
			notDeliveredTag: "Not deliv.",
			notCollectedTag: "Not coll.",
			cancelledTag: "Cancelled"
		},
		adjustments: {
			heading: "Today's Operational Adjustments",
			subtitle: "Vacations, quantity overrides, planned extras, staff leaves, and shop holidays affecting {{date}}.",
			shopHolidaysBtn: "Shop Holidays",
			operationsCalendarBtn: "Operations Calendar",
			onVacationToday: "On Vacation Today",
			upcomingCount: "{{count}} upcoming",
			suppressedLines: "Suppressed Lines",
			suppressedLinesSub: "Vacations, skips & holidays",
			qtyOverridesExtras: "Qty Overrides & Extras",
			qtyOverridesExtrasSub: "Overrides / planned extras",
			staffOnLeaveToday: "Staff on Leave Today",
			uncoveredCustomers: "{{count}} uncovered customers",
			upcomingHolidays: "Upcoming Holidays",
			noUpcomingClosures: "No upcoming closures"
		},
		requirements: {
			heading: "Dairy Products & Daily Milk Requirements",
			subtitlePrefix: "Expected requirement forecast for ",
			subtitleSuffix: " (planning forecast only, not collected revenue or marked deliveries).",
			productsRatesBtn: "Products & Rates",
			subscriptionsBtn: "Subscriptions",
			dailyForecastBtn: "Daily Forecast",
			activeProducts: "Active Products",
			inactiveCatalogItems: "{{count}} inactive catalog items",
			customerSubscriptions: "Customer Subscriptions",
			subscriptionsSub: "{{paused}} paused · {{without}} w/o plan",
			todayMorningExpected: "Today Morning Expected",
			scheduledCustomers: "{{count}} scheduled customers",
			todayEveningExpected: "Today Evening Expected",
			unassignedExpectedLines: "{{count}} unassigned expected lines",
			colProduct: "Product",
			colMorning: "Morning",
			colEvening: "Evening",
			colExpectedTotal: "Expected Total"
		},
		shortcuts: {
			operationsTitle: "Shop & Team Operations",
			customersTitle: "Manage Customers & CSV Import",
			customersSub: "Add, pause, deactivate, assign staff, or import registers",
			employeesTitle: "Delivery Team & Permissions",
			employeesSub: "Create staff logins, reset passwords, configure access",
			routesTitle: "Delivery Routes & Sequencing",
			routesSub: "Organize colonies and door-to-door stop order",
			posTitle: "Walk-in Sales & POS Foundation",
			posSub: "Status: {{status}} · {{staff}} POS-authorized staff",
			setupWizard: "Setup Wizard",
			shopSettings: "Shop Settings",
			subscription: "Subscription",
			financeTitle: "Billing, Payments, Expenses & Reports",
			activeBadge: "Active",
			monthlyBillsTitle: "Monthly Bills & Invoices",
			monthlyBillsSub: "Calendar-month billing, bulk runs, printable bills & period close.",
			paymentsLedgerTitle: "Payments & Ledger",
			paymentsLedgerSub: "Cash & UPI collections, invoice allocation & advance credits.",
			shopExpensesTitle: "Shop Expenses",
			shopExpensesSub: "Procurement, fuel, packaging & daily shop cash outflows.",
			financialReportsTitle: "Financial Reports",
			financialReportsSub: "Dues aging, cash movement, unbilled deliveries & audit checks."
		},
		more: {
			pageTitle: "More Options",
			groups: {
				teamCatalog: "Team, Catalog & Customers",
				moneyReports: "Money, Bills & Reports",
				dailySchedules: "Daily Operations & Schedules",
				accountSetup: "Plan, Settings & Setup"
			},
			links: {
				employees: {
					title: "Team & Permissions",
					description: "Manage staff logins, password resets, and operational permissions"
				},
				deliveries: {
					title: "Daily Deliveries",
					description: "Generate daily sheets, mark delivered, handle skips & extras"
				},
				pickups: {
					title: "Daily Store Pickups",
					description: "Manage scheduled counter pickup queue, quantities & collections"
				},
				pos: {
					title: "Walk-in POS Foundation",
					description: "Configure counter rules, staff POS access & catalog readiness"
				},
				billing: {
					title: "Monthly Bills & Invoices",
					description: "Generate calendar-month bills, previews, void/reissue & period close"
				},
				payments: {
					title: "Payments & Customer Ledger",
					description: "Record Cash/UPI receipts, allocate bills & manage advances"
				},
				expenses: {
					title: "Shop Expenses",
					description: "Track procurement, fuel, packaging & dairy operating expenses"
				},
				reports: {
					title: "Financial Reports & Reconciliation",
					description: "Outstanding dues aging, cash flow, unbilled deliveries & audit checks"
				},
				products: {
					title: "Products & Milk Rate Cards",
					description: "Configure milk & dairy units and effective-dated rates"
				},
				subscriptions: {
					title: "Customer Milk Subscriptions",
					description: "View and filter recurring morning & evening schedules"
				},
				requirements: {
					title: "Daily Requirement Forecast",
					description: "Expected quantity totals by product, employee & route"
				},
				calendar: {
					title: "Operations Calendar",
					description: "Vacations, skips, overrides, staff leaves & shop holidays"
				},
				holidays: {
					title: "Shop Holidays & Closures",
					description: "Announce full-day or shift closures with impact preview"
				},
				routes: {
					title: "Delivery Routes & Sequencing",
					description: "Create colony routes and order customer stops"
				},
				importCsv: {
					title: "Import Customers (CSV)",
					description: "Upload existing customer register from spreadsheet"
				},
				subscription: {
					title: "Subscription & Plan Limits",
					description: "View plan usage, trial or renewal status"
				},
				setup: {
					title: "Guided Shop Setup Wizard",
					description: "Step-by-step setup checklist for profile, products, team & customers"
				},
				settings: {
					title: "Shop Settings & Billing Rules",
					description: "WhatsApp number, UPI details, invoice prefixes & due days"
				}
			}
		},
		operationsHub: {
			pageTitle: "Daily Operations",
			todayHeading: "Today's Counter & Route Work",
			todaySubtitle: "Open the operational sheets and tools enabled for your shop.",
			planningHeading: "Schedules, Forecast & Holidays"
		},
		simplified: {
			quickActionsLabel: "Quick Actions",
			addCustomerAction: "Add Customer",
			openDeliveryAction: "Daily Deliveries",
			openPickupAction: "Store Pickups",
			openPosAction: "Walk-in POS",
			openOperationsAction: "Daily Operations",
			receivePaymentAction: "Receive Payment",
			monthlyBillingAction: "Monthly Billing",
			totalCustomersCard: "Total Customers",
			todayProgressCard: "Today's Progress",
			todayPickupOnlySub: "{{collected}} collected · {{pending}} pending",
			todayDeliveryAndPickupSub: "Delivery {{delivered}}/{{total}} · Pickup {{pickupCollected}}/{{pickupTotal}}",
			posActiveCard: "Active",
			posPausedCard: "Setup / Paused",
			posStaffSub: "{{staff}} counter staff authorized",
			todayCollectionCard: "Today's Collection",
			todayCollectionSub: "{{count}} payment(s) · Month {{monthTotal}}",
			outstandingPaymentsCard: "Outstanding Payments",
			pendingWorkHeading: "Pending Daily Work",
			pendingWorkSubtitle: "Items that need your attention today",
			allCaughtUpTitle: "All daily tasks are up to date",
			allCaughtUpSub: "No pending stops, missing rates, or unassigned customers right now.",
			pendingUnassignedTitle: "{{count}} active customer(s) without assigned staff",
			pendingUnassignedSub: "Assign delivery staff so stops appear on daily sheets.",
			pendingStopsTitle: "{{count}} delivery stop(s) pending today",
			pendingStopsSub: "Open today’s delivery sheet to track or mark completed.",
			pendingMissingRatesTitle: "{{count}} item(s) missing product rates today",
			pendingMissingRatesSub: "Add effective rates before billing these deliveries.",
			pendingLeaveCoverageTitle: "{{count}} uncovered stop(s) due to staff leave today",
			pendingLeaveCoverageSub: "Assign temporary coverage in the operations calendar.",
			pendingPickupsTitle: "{{count}} store pickup(s) waiting at counter",
			pendingPickupsSub: "Confirm customer collections or mark not collected.",
			pendingUnbilledTitle: "{{count}} delivered item(s) ready to bill this month",
			pendingUnbilledSub: "Estimated value {{amount}} in current billing cycle.",
			pendingOpeningBalancesTitle: "{{count}} customer opening balance(s) to review",
			pendingOpeningBalancesSub: "Import historical balances into the ledger.",
			moreDetailsShow: "Show more shop details",
			moreDetailsHide: "Hide extra shop details",
			staffLink: "Team & Staff",
			productsLink: "Products & Rates",
			expensesLink: "Shop Expenses",
			allToolsLink: "All Tools & Settings"
		},
		comingSoon: {
			badge: "Coming Soon · {{phase}}",
			returnToDashboard: "Return to Dashboard"
		}
	},
	onboarding: {
		checklist: {
			dismissError: "Unable to dismiss checklist right now.",
			resumeError: "Unable to reopen checklist right now.",
			pausedBanner: "Shop Setup Checklist paused ({{percent}}% ready). Resume anytime.",
			restoring: "Restoring...",
			showChecklist: "Show Checklist",
			openWizard: "Open Wizard",
			sectionAria: "Shop Setup Checklist",
			progressLine: "Guided Setup · {{completed}} of {{total}} completed · {{percent}}% ready",
			finishHeading: "Finish setting up {{shopName}}",
			finishSubtitle: "Complete the essential steps below or open the step-by-step wizard to configure products, riders, customers, and daily milk schedules.",
			continueStepBtn: "Continue Setup (Step {{step}})",
			dismissAria: "Dismiss setup checklist",
			dismissTitle: "Dismiss checklist for now",
			actionReview: "Review",
			actionRevisit: "Revisit",
			actionSetup: "Set up"
		},
		wizard: {
			pageTitle: "Guided Shop Setup",
			loadingLabel: "Loading guided shop setup",
			loadError: "Unable to load shop setup progress.",
			progressLine: "{{code}} · Step {{step}} of {{total}} · {{percent}}% ready",
			heading: "{{shopName}} Setup Guide",
			subtitle: "Progress is saved automatically from your real shop records. You can skip optional steps or pause and resume anytime.",
			saveAndResumeLater: "Save & Resume Later",
			readOnlyBanner: "Your subscription is currently in read-only mode ({{status}}). Renew your DailyDoodh plan in Step 2 to make business changes.",
			saveProgressError: "Unable to save setup progress. Your entries are preserved — please retry.",
			saveProfileError: "Unable to save shop profile details. Your draft is preserved — please check and retry.",
			missingProfileRequired: "Please fill in all required shop profile fields before continuing.",
			duplicateRouteError: "A delivery route named \"{{name}}\" already exists.",
			routeCreatedSuccess: "Delivery route created and added to your setup.",
			routeCreateError: "Unable to create delivery route.",
			missingRouteFields: "Enter both a route name and locality/area.",
			employeeAddedSuccess: "Delivery employee {{name}} added.",
			employeeAddError: "Unable to add delivery employee.",
			missingEmployeeFields: "Enter the delivery rider name and 10-digit mobile number.",
			launchError: "Unable to complete onboarding right now. Please ensure at least one active product with a selling rate is configured.",
			loadProductsError: "Unable to load products.",
			stepMetaLine: "Step {{step}}",
			coreStep: "Core Step",
			optionalStep: "Optional Step",
			stepStatus: {
				COMPLETED: "Done",
				IN_PROGRESS: "In Progress",
				SKIPPED: "Skipped",
				PENDING: "Pending"
			},
			shortTabs: {
				1: "Profile",
				2: "Plan & Trial",
				3: "Products",
				4: "Team & Routes",
				5: "Customers",
				6: "Subscriptions",
				7: "Branding & Go"
			},
			stepTitles: {
				SHOP_PROFILE: "Confirm Shop Profile & Shifts",
				SUBSCRIPTION_REVIEW: "Review Plan & Free Trial",
				MILK_PRODUCTS: "Configure Milk Products & Rates",
				TEAM_AND_ROUTES: "Add Delivery Team & Routes",
				CUSTOMERS: "Add Customers (Manual or CSV)",
				MILK_SUBSCRIPTIONS: "Assign Daily Milk Subscriptions",
				BRANDING_AND_LAUNCH: "Branding, UPI QR & Launch"
			},
			step1: {
				shopName: "Shop Name *",
				ownerName: "Owner Name *",
				contactMobile: "Contact Mobile *",
				whatsappNumber: "WhatsApp Business Number (Optional)",
				whatsappPlaceholder: "10-digit WhatsApp number",
				streetAddress: "Shop Street Address *",
				locality: "Locality / Area (Optional)",
				localityPlaceholder: "e.g., Kothrud, Sector 14",
				city: "City *",
				state: "State *",
				pinCode: "PIN Code *",
				morningShift: "Morning Delivery Shift",
				morningStartTime: "Morning Start Time",
				eveningShift: "Evening Delivery Shift",
				eveningStartTime: "Evening Start Time",
				openFullSettings: "Open full Shop Settings →",
				confirmAndContinue: "Confirm Profile & Continue"
			},
			step2: {
				selectedPlan: "Selected Plan",
				perMonthAfterTrial: "/month after trial",
				subscriptionStatus: "Subscription Status",
				daysRemaining: "{{days}}d remaining",
				endsSuffix: " · ends {{date}}",
				planCapacity: "Plan Capacity",
				customersCount: "{{count}} customers",
				employeesCount: "{{count}} delivery employees",
				upiNoteTitle: "Platform Subscription vs. Your Shop UPI Collection",
				upiNoteBodyPrefix: "Your DailyDoodh platform subscription uses the platform UPI configured by DailyDoodh admin (only when renewing or upgrading). Your customers pay ",
				upiNoteBodyStrong: "your shop's own UPI ID",
				upiNoteBodySuffix: " directly on monthly milk bills, configured separately in Step 7.",
				viewBillingBtn: "View SaaS Billing & UPI Renewal",
				skipForNow: "Skip for now",
				acknowledgeContinue: "Acknowledge & Continue"
			},
			step3: {
				configuredCount: "{{count}} active product(s) with selling rates configured",
				addAtLeastOne: "Add at least 1 active milk or dairy product with a selling rate",
				examplesHint: "Examples: Buffalo Milk (Litre), Cow Milk (Litre), A2 Milk, Curd (Kg), Paneer.",
				addProductBtn: "Add Milk Product & Rate",
				fullCatalogBtn: "Full Catalog",
				colProduct: "Product",
				colUnit: "Unit",
				colCurrentRate: "Current Rate",
				rateMissing: "Rate missing",
				productsWithoutRateWarning: "{{count}} product(s) do not have an effective selling rate today.",
				setRateCardLink: "Set Rate Card",
				continueBtn: "Continue to Team & Routes"
			},
			step4: {
				quickAddEmployeeTitle: "Quick Add Delivery Employee ({{active}}/{{limit}})",
				manageStaffLink: "Manage Staff",
				riderNamePlaceholder: "Rider full name *",
				riderMobilePlaceholder: "10-digit mobile *",
				shiftMorning: "Morning Shift",
				shiftEvening: "Evening Shift",
				shiftBoth: "Both Shifts",
				addingRider: "Adding...",
				addRiderBtn: "Add Delivery Rider",
				credentialsTitle: "One-Time Login Credentials ({{name}})",
				credentialsMobileLabel: "Mobile:",
				credentialsTempPasswordLabel: "Temp Password:",
				copyCredentialsText: "DailyDoodh Rider Login\nMobile: {{mobile}}\nTemp Password: {{password}}",
				copiedBtn: "Copied",
				copyCredentialsBtn: "Copy Credentials",
				quickAddRouteTitle: "Quick Add Delivery Route ({{count}})",
				manageRoutesLink: "Manage Routes",
				routeNamePlaceholder: "Route name (e.g., Morning Route A) *",
				routeLocalityPlaceholder: "Colony / Locality covered *",
				addRouteBtn: "Add Delivery Route",
				optionalHolidaysLabel: "Optional Shop Holidays: {{count}}",
				configureHolidaysLink: "Configure Holidays →",
				configuredStaffTitle: "Configured Staff ({{count}})",
				noStaffYet: "No delivery riders added yet (optional for solo owners).",
				configuredRoutesTitle: "Configured Routes ({{count}})",
				noRoutesYet: "No routes added yet.",
				routesNotRequiredTitle: "Delivery Routes Not Required",
				routesNotRequiredBody: "Your shop does not currently have the Home Delivery module enabled. You can manage store pickup or POS staff without configuring doorstep delivery routes.",
				continueBtn: "Continue to Customers"
			},
			step5: {
				customersRegisteredCount: "{{count}} / {{limit}} customers registered",
				subtitle: "You can add households one by one (including opening due or advance balances) or import your register via CSV.",
				addCustomerBtn: "Add Customer",
				importCsvBtn: "Import CSV",
				colCustomer: "Customer",
				colMobile: "Mobile",
				colShift: "Shift",
				colOpeningBalance: "Opening Balance",
				openingNone: "None",
				openRegisterLink: "Open Customers Register →",
				continueBtn: "Continue to Milk Subscriptions"
			},
			step6: {
				summaryCount: "{{lines}} subscription line(s) across {{customers}} customer(s)",
				subtitle: "Assign daily, alternate-day, or weekday milk delivery quantities per household.",
				viewAllLink: "View All Subscriptions →",
				needProductWarning: "Configure at least one priced milk product first.",
				goToStep3: "Go to Step 3",
				needCustomerWarning: "Add at least one customer before assigning a subscription.",
				goToStep5: "Go to Step 5",
				selectCustomerAria: "Select customer for subscription",
				assignSubscriptionBtn: "Assign Milk Subscription",
				reviewFinalizeBtn: "Review & Finalize",
				posOnlyNotRequiredTitle: "Recurring Milk Subscriptions Not Required",
				posOnlyNotRequiredBody: "Your shop currently operates with Walk-in POS only. You can proceed straight to branding and launch without assigning recurring milk subscriptions."
			},
			step7: {
				optionalTitle: "Optional Logo, Customer UPI QR & WhatsApp Templates",
				logoUploaded: "Logo uploaded",
				noLogoYet: "No logo yet",
				upiQrReady: "Shop UPI QR ready",
				upiOptional: "Shop UPI ID optional",
				customWaActive: "Custom WhatsApp templates",
				defaultWaActive: "Default WhatsApp templates active",
				hideBrandingEditor: "Hide Branding Editor",
				customizeBrandingBtn: "Customize Logo, UPI QR & WhatsApp",
				openDocSettingsLink: "Open Document Settings →",
				launchBlockedWarning: "Please configure at least one milk product with an active selling rate in Step 3 before launching daily operations.",
				finishingSetup: "Finishing Setup...",
				completeSetupBtn: "Complete Setup & Start Daily Operations"
			}
		}
	},
	operations: {
		dailyRequirements: {
			pageTitle: "Daily Requirement Forecast",
			headerTitle: "Expected Requirement Forecast",
			headerSubtitle: "Planning-only expected procurement & dispatch totals from active customer subscriptions (excludes paused/inactive customers and does not generate actual deliveries).",
			forecastDateAria: "Forecast date",
			loading: "Calculating expected daily requirement",
			loadError: "Unable to calculate daily requirement.",
			kpi: {
				customersLinesSummary: "{{customers}} customers · {{lines}} expected lines",
				morningTitle: "Morning Expected Requirement",
				morningLinesCount: "{{count}} morning lines",
				eveningTitle: "Evening Expected Requirement",
				eveningLinesCount: "{{count}} evening lines",
				unassignedTitle: "Unassigned Expected Deliveries",
				unassignedSummary: "Across {{count}} unassigned customers"
			},
			adjustments: {
				title: "Operational Adjustments (Vacations, Holidays, Overrides, Extras & Coverage)",
				openCalendarLink: "Open Operations Calendar →",
				suppressed: "Suppressed",
				suppressedBreakdown: "Vac {{vac}} · Skip {{skip}} · Hol {{hol}}",
				qtyOverrides: "Qty Overrides",
				plannedExtras: "Planned Extras",
				staffOnLeave: "Staff on Leave",
				tempCoverage: "Temp Coverage",
				coverageGaps: "Coverage Gaps",
				baseRecurring: "Base Recurring:",
				vacation: "− Vacation:",
				skips: "− Skips:",
				holiday: "− Holiday:",
				plusOverride: "+ Override:",
				minusOverride: "− Override:",
				extras: "+ Extras:",
				finalExpected: "= Final Expected:"
			},
			emptyTitle: "No expected deliveries on {{date}}",
			emptyDescription: "No active customer subscriptions match this date's recurrence schedule.",
			productTotals: {
				title: "Product-Wise Expected Totals",
				product: "Product",
				morning: "Morning",
				evening: "Evening",
				totalExpected: "Total Expected"
			},
			employeeTotals: {
				title: "Employee-Wise Load ({{count}})",
				empty: "No assigned employee deliveries for this date.",
				customersLines: "{{customers}} customers · {{lines}} lines"
			},
			routeTotals: {
				title: "Route-Wise Breakdown ({{count}})",
				empty: "No route-tagged deliveries for this date.",
				customersLines: "{{customers}} customers · {{lines}} lines"
			},
			unassigned: {
				title: "Unassigned Customers Scheduled on {{date}} ({{count}})",
				assignStaffLink: "Assign Staff →"
			},
			customerLines: {
				title: "Scheduled Customer Delivery Lines ({{count}})",
				customer: "Customer",
				product: "Product",
				shift: "Shift",
				qty: "Qty",
				employeeRoute: "Employee / Route",
				estCharge: "Est. Charge",
				plannedExtraDot: "· Planned Extra",
				plannedExtra: "Planned Extra",
				regularPrefix: "Regular",
				unassigned: "Unassigned",
				temporaryCoverage: "Temporary coverage (from {{name}})",
				regularStaffFallback: "regular staff",
				noRoute: "No route",
				rateMissing: "Rate Missing"
			}
		},
		deliveries: {
			pageTitle: "Daily Deliveries",
			readOnlyBanner: "Subscription is read-only. You can inspect delivery sheets, but marking or modifying deliveries is disabled until renewal.",
			dismissAria: "Dismiss",
			dateAria: "Delivery business date",
			jumpToToday: "Jump to Today ({{date}})",
			allShifts: "All Shifts",
			generating: "Generating...",
			generateDeliveries: "Generate Deliveries",
			reconciling: "Reconciling...",
			reconcilePending: "Reconcile Pending",
			futureNotice: "Future dates cannot be generated into delivery execution records in advance. View expected milk quantities on the forecast screen.",
			openForecastLink: "Open Daily Forecast",
			searchPlaceholder: "Search customer, phone, address...",
			filterEmployeeAria: "Filter by delivery employee",
			allEmployees: "All Employees",
			unassignedStopsOnly: "Unassigned Stops Only",
			filterRouteAria: "Filter by route",
			allRoutes: "All Routes",
			noRoute: "No Route",
			filterStatusAria: "Filter by stop status",
			allStopStatuses: "All Stop Statuses",
			simplified: {
				moreFilters: "More filters",
				hideFilters: "Hide filters",
				tabPending: "Pending",
				tabCompleted: "Completed",
				tabAll: "All Stops",
				tabPendingCount: "Pending ({{count}})",
				tabCompletedCount: "Completed ({{count}})",
				tabAllCount: "All ({{count}})",
				progressTitle: "Today's Delivery Progress",
				progressSummary: "{{handled}} / {{total}} stops handled ({{pct}}%)",
				productTotalsToggle: "Product quantities summary ({{count}})"
			},
			kpi: {
				totalStops: "Total Stops",
				stopsSummary: "{{pending}} pending · {{delivered}} delivered",
				deliveryItems: "Delivery Items",
				itemsSummary: "{{missed}} missed · {{cancelled}} cancelled · {{extra}} extra",
				actualDeliveredValue: "Actual Delivered Value",
				expectedValuePrefix: "Expected: {{amount}}",
				attentionNeeded: "Attention Needed",
				attentionSummary: "{{unassigned}} unassigned · {{missingRate}} rate missing"
			},
			unassignedBannerPrefix: "pending delivery stop(s) have no assigned delivery employee.",
			filterUnassignedBtn: "Filter Unassigned Stops",
			productTable: {
				product: "Product",
				scheduled: "Scheduled",
				delivered: "Delivered",
				actualValue: "Actual Value"
			},
			bulk: {
				clearSelection: "Clear Selection ({{count}})",
				selectPendingStops: "Select Pending Stops ({{count}})",
				showingStops: "Showing {{shown}} of {{total}} stops",
				bulkMarkDelivered: "Bulk Mark Delivered ({{count}})",
				bulkReassign: "Bulk Reassign",
				reassignTitle: "Reassign {{count}} Selected Stop(s)"
			},
			loadingSheet: "Loading daily delivery sheet",
			loadError: "Unable to load deliveries.",
			emptyTitle: "No delivery stops generated for this view",
			emptyDescription: "Click Generate Deliveries to create today's persistent delivery sheet from active customer subscriptions, or adjust your filters.",
			stopCard: {
				selectStopAria: "Select stop for {{name}}",
				staffLabel: "Staff:",
				unassigned: "Unassigned",
				tempCoverage: "· Temporary coverage",
				routeLabel: "Route:",
				instructions: "Instructions: {{text}}",
				markStopDelivered: "Mark Stop Delivered",
				extraItem: "Extra Item",
				reassign: "Reassign",
				reassignTitleSingle: "Reassign {{name}}",
				history: "History"
			},
			itemRow: {
				plannedExtra: "Planned Extra",
				extraOrder: "Extra Order",
				recurring: "Recurring",
				billingLocked: "· Billing Locked",
				scheduledLabel: "Scheduled:",
				regularPrefix: "Regular",
				deliveredLabel: "Delivered:",
				rateUnavailableLink: "Rate Unavailable — Configure Rate",
				actualPrefix: "Actual: {{amount}}",
				estPrefix: "Est: {{amount}}",
				cancelledPrefix: "Cancelled: {{source}}",
				deliver: "Deliver",
				adjustQty: "Adjust Qty",
				notDelivered: "Not Delivered",
				cancel: "Cancel",
				correct: "Correct"
			},
			pagination: {
				summary: "Page {{page}} of {{totalPages}}",
				previous: "Previous",
				next: "Next"
			},
			modals: {
				historical: {
					title: "Generate Historical Delivery Sheet ({{date}})",
					description: "You are generating missing delivery stops for a past business date. Please provide an audit reason. Existing completed items will never be overwritten.",
					placeholder: "e.g. Missed generating yesterday morning sheet",
					confirm: "Confirm Generate"
				},
				bulkComplete: {
					title: "Confirm Bulk Delivery Completion",
					descriptionPrefix: "Mark all pending items across ",
					descriptionSuffix: " selected stop(s) as delivered at their scheduled quantities? Stops with missing product rates will block the batch cleanly without partial updates.",
					notesPlaceholder: "Optional note for batch audit log",
					completing: "Completing...",
					confirm: "Confirm Bulk Complete"
				},
				reassign: {
					assignToLabel: "Assign To Delivery Employee",
					unassignedOption: "Unassigned",
					reasonLabel: "Reason (Optional)",
					reasonPlaceholder: "e.g. Route cover for today",
					saveAssignment: "Save Assignment"
				},
				extra: {
					title: "Add Extra Item — {{name}}",
					productLabel: "Product",
					quantityLabel: "Quantity",
					unitLabel: "Unit",
					markDeliveredLabel: "Mark extra item as delivered immediately",
					noteLabel: "Note (Optional)",
					notePlaceholder: "e.g. Guest request",
					adding: "Adding...",
					submit: "Add Extra Item"
				},
				adjust: {
					title: "Adjust Quantity — {{product}}",
					scheduledPrefix: "Scheduled:",
					descriptionSuffix: ". Adjusting this delivery will not modify the recurring subscription.",
					deliveredQtyLabel: "Delivered Quantity",
					unitLabel: "Unit",
					reasonLabel: "Reason for Adjustment (Required)",
					reasonPlaceholder: "e.g. Customer asked for half quantity today",
					submit: "Mark Delivered"
				},
				exception: {
					titleNotDelivered: "Mark Item Not Delivered",
					titleCancel: "Cancel Delivery Item",
					description: "{{product}} — recorded delivered quantity and charge will be ₹0 while preserving scheduled history.",
					reasonCategoryLabel: "Reason Category",
					detailsLabel: "Details",
					requiredSuffix: "(Required)",
					optionalSuffix: "(Optional)",
					placeholder: "e.g. Customer called to skip today"
				},
				correct: {
					title: "Correct Delivery — {{product}}",
					description: "Corrections are logged in the immutable audit trail and recalculate actual amount using the item's frozen rate snapshot.",
					statusLabel: "Corrected Status",
					statusDelivered: "Delivered",
					statusNotDelivered: "Not Delivered",
					statusCancelled: "Cancelled",
					statusPending: "Restore to Pending",
					deliveredQtyLabel: "Delivered Qty",
					unitLabel: "Unit",
					reasonCategoryLabel: "Reason Category",
					auditReasonLabel: "Correction Audit Reason (Required)",
					auditReasonPlaceholder: "e.g. Employee accidentally marked wrong bottle count",
					submit: "Save Correction"
				},
				history: {
					title: "Stop Delivery Audit History",
					loading: "Loading delivery events",
					empty: "No audit events recorded yet.",
					actorPrefix: "Actor: {{name}} ({{role}})",
					reasonPrefix: "Reason: {{reason}}"
				}
			},
			exceptions: {
				CUSTOMER_UNAVAILABLE: "Customer unavailable / door locked",
				CUSTOMER_REQUESTED_SKIP: "Customer requested skip",
				CUSTOMER_ON_VACATION: "Customer on vacation",
				SHOP_CLOSED: "Shop closed / holiday",
				ADDRESS_UNREACHABLE: "Address unreachable / blocked",
				PRODUCT_UNAVAILABLE: "Product out of stock",
				DELIVERY_FAILED: "Delivery failed on route",
				OTHER: "Other reason"
			},
			units: {
				litre: "Litres (L)",
				ml: "Millilitres (ml)",
				kg: "Kilograms (kg)",
				gram: "Grams (g)",
				piece: "Pieces",
				packet: "Packets"
			},
			banners: {
				generated: "Generated {{stops}} stop(s) and {{items}} delivery item(s){{unresolvedSuffix}}.",
				generatedUnresolvedSuffix: " ({{count}} item(s) have unresolved rates)",
				generateError: "Unable to generate deliveries.",
				historicalReconcileReason: "Shop owner historical sheet reconciliation",
				reconciled: "Reconciled sheet: +{{added}} added, {{updated}} updated, {{cancelled}} cancelled, {{assignments}} stop assignments synced, {{preserved}} completed preserved.",
				reconcileError: "Unable to reconcile deliveries.",
				stopDelivered: "Stop marked delivered.",
				stopDeliverError: "Unable to mark stop delivered.",
				itemDelivered: "Delivery item marked delivered.",
				itemDeliverError: "Unable to complete delivery item.",
				itemStatusUpdated: "Delivery item status updated.",
				itemStatusError: "Unable to update item status.",
				extraAdded: "Extra product item added.",
				extraAddError: "Unable to add extra item.",
				correctionSaved: "Delivery correction recorded.",
				correctionError: "Unable to correct delivery item.",
				reassigned: "Updated assignment for {{count}} delivery stop(s).",
				reassignError: "Unable to reassign stops.",
				bulkCompleted: "Bulk completed {{stops}} stop(s) ({{items}} items).",
				bulkCompleteError: "Bulk completion failed."
			}
		},
		calendar: {
			pageTitle: "Operations Calendar",
			headerTitle: "Unified Operations Calendar",
			headerSubtitle: "Customer vacations, skips, quantity overrides, planned extras, employee leaves, temporary coverage, and shop holidays in one schedule view.",
			monthly: "Monthly",
			weekly: "Weekly",
			prevPeriodAria: "Previous period",
			today: "Today",
			nextPeriodAria: "Next period",
			selectMonthAria: "Select month",
			filterEventTypeAria: "Filter calendar by event type",
			allEvents: "All Operational Events",
			filterOptions: {
				VACATION: "Customer Vacations",
				SKIP_DELIVERY: "Customer Skips",
				QUANTITY_OVERRIDE: "Quantity Overrides",
				EXTRA_REQUIREMENT: "Planned Extras",
				EMPLOYEE_LEAVE: "Employee Leaves",
				TEMPORARY_COVERAGE: "Temporary Coverage",
				SHOP_HOLIDAY: "Shop Holidays"
			},
			filterEmployeeAria: "Filter calendar by employee",
			allEmployees: "All Employees",
			filterRouteAria: "Filter calendar by route",
			allRoutes: "All Routes",
			loading: "Loading operations calendar",
			loadError: "Unable to load operations calendar.",
			scheduledItemsCount: "{{count}} scheduled item(s)",
			moreCount: "+{{count}} more",
			eventTypes: {
				VACATION: "Vacation",
				SKIP_DELIVERY: "Skip",
				QUANTITY_OVERRIDE: "Qty Override",
				EXTRA_REQUIREMENT: "Planned Extra",
				EMPLOYEE_LEAVE: "Staff Leave",
				TEMPORARY_COVERAGE: "Temp Coverage",
				SHOP_HOLIDAY: "Shop Holiday"
			},
			drawer: {
				selectedDateLabel: "SELECTED DATE · {{date}}",
				title: "Day Operational Summary",
				openDeliveriesLink: "Open Deliveries →",
				loading: "Loading day summary",
				expectedTotal: "Expected Total",
				customersLines: "Customers / Lines",
				phase5Title: "Operational Adjustments",
				phase5Line1: "Suppressed: {{suppressed}} · Qty Overrides: {{overrides}} · Extras: {{extras}}",
				phase5Line2: "Staff on Leave: {{leave}} · Temp Coverage: {{coverage}}",
				eventsTitle: "Events on {{date}} ({{count}})",
				noEvents: "No operational exceptions, leaves, or holidays on this date."
			}
		},
		holidays: {
			pageTitle: "Shop Holidays & Closures",
			headerTitle: "Shop Holidays & Closure Schedule",
			headerSubtitle: "Announce festival or maintenance closures for all shifts or a single shift. Suppresses forecast demand and cancels uncompleted pending delivery items cleanly.",
			filterStatusAria: "Filter holidays by status",
			allStatuses: "All Statuses",
			scheduled: "Scheduled",
			cancelled: "Cancelled",
			scheduleHolidayBtn: "Schedule Shop Holiday",
			loading: "Loading shop holidays",
			loadError: "Unable to load shop holidays.",
			emptyTitle: "No shop holidays scheduled",
			emptyDescription: "Your dairy shop delivers on its regular schedule. Use Schedule Shop Holiday to record a shop closure.",
			card: {
				reasonPrefix: "Reason:",
				noteSuffix: " · Note: {{note}}",
				cancelledMeta: "Cancelled: {{reason}} ({{date}})",
				auditHistory: "Audit History",
				edit: "Edit",
				cancelHoliday: "Cancel Holiday"
			},
			modal: {
				editTitle: "Edit Shop Holiday",
				createTitle: "Schedule Shop Holiday",
				holidayNameLabel: "Holiday Name",
				holidayNamePlaceholder: "e.g. Diwali Morning Closure",
				startDateLabel: "Start Date",
				endDateLabel: "End Date (Inclusive)",
				affectedShiftLabel: "Affected Shift",
				shiftOptions: {
					ALL_SHIFTS: "All Shifts (Full Day Closure)",
					MORNING: "Morning Shift Only",
					EVENING: "Evening Shift Only"
				},
				reasonLabel: "Reason",
				reasonPlaceholder: "e.g. Festival holiday",
				notesLabel: "Notes (Optional)",
				calculating: "Calculating...",
				refreshPreview: "Refresh Preview",
				previewImpact: "Preview Impact",
				saving: "Saving...",
				confirmHoliday: "Confirm Holiday"
			},
			preview: {
				title: "Holiday Closure Impact Preview",
				affectedDays: "Affected Days: {{count}}",
				customerVisits: "Customer Visits: {{count}}",
				recurringLines: "Recurring Lines: {{count}}",
				plannedExtras: "Planned Extras: {{count}}",
				alreadySuppressed: "Already Suppressed: {{count}}",
				estChargeImpact: "Est. Charge Impact: {{amount}}",
				pendingToday: "Pending Items Today: {{count}}",
				protectedDelivered: "Protected Delivered: {{count}}",
				totalExpectedReduction: "Total Expected Reduction:",
				overlappingTitle: "Overlapping Shop Holiday"
			},
			cancelModal: {
				title: "Cancel Shop Holiday ({{name}})",
				description: "Cancelling restores eligible pending delivery items on today's sheet if already generated, without disturbing completed deliveries.",
				placeholder: "Reason (optional)",
				keepHoliday: "Keep Holiday",
				confirmCancel: "Confirm Cancel",
				defaultReason: "Holiday cancelled by shop owner"
			},
			auditModal: {
				title: "Holiday Audit Trail",
				loading: "Loading holiday audit events"
			},
			banners: {
				updated: "Shop holiday updated and reconciled.",
				created: "Shop holiday scheduled and deliveries reconciled.",
				cancelled: "Shop holiday cancelled and eligible deliveries restored.",
				previewError: "Unable to preview holiday impact.",
				nameRequired: "Holiday name is required.",
				saveError: "Unable to save shop holiday.",
				cancelError: "Unable to cancel holiday."
			}
		}
	},
	pos: {
		pageTitle: "Walk-in POS",
		loadingLabel: "Loading walk-in POS foundation",
		loadError: "Unable to load walk-in POS configuration.",
		shopHeading: "Walk-in Sales & POS Foundation",
		shopSubtitle: "Configure counter rules, staff permissions, and catalog readiness. Walk-in checkout and billing stay paused until the next release.",
		configureSettingsBtn: "Configure POS Rules",
		manageStaffBtn: "Manage Staff Access",
		platformGateClosedNotice: "Platform feature gate ENABLE_POS_SALES is currently paused. You can prepare shop rules and staff permissions safely ahead of rollout.",
		shopOptInDisabledNotice: "Platform POS is enabled, but your shop counter opt-in is currently turned off in Shop Settings.",
		foundationReadyNotice: "Walk-in POS counter rules and staff permissions are active for foundation verification. Checkout transactions will open in the next phase.",
		statusEnabled: "Enabled",
		statusPaused: "Paused",
		statusDisabled: "Disabled",
		statusActive: "Active",
		statusLocked: "Locked",
		cards: {
			platformGate: "Platform Feature Gate",
			shopOptIn: "Shop Counter Opt-In",
			effectivePrefix: "Effective counter status:",
			catalogReadiness: "Standard-Rate Catalog",
			catalogSub: "{{unpriced}} unpriced · effective {{date}}",
			teamReadiness: "Authorized POS Staff",
			teamSub: "Active staff with Walk-in POS permission"
		},
		rulesHeading: "Counter Configuration Rules",
		editRulesLink: "Edit in Shop Settings",
		rules: {
			receiptPrefix: "POS Receipt Prefix",
			allowDiscounts: "Counter Discounts",
			discountsAllowedWithCap: "Allowed (max {{percent}}%)",
			customerAssociation: "Optional Customer Link",
			walkInCredit: "Walk-in Credit / Khata",
			counterNotes: "Counter Notes"
		},
		isolationHeading: "Financial Isolation & Lifecycle",
		isolationDesc: "Walk-in POS sales remain cleanly separated from recurring subscriptions, monthly milk invoices, customer ledger dues, and route delivery sheets.",
		isolatedTag: "Isolated",
		isolation: {
			subscriptions: "Recurring Milk Subscriptions",
			invoices: "Monthly Customer Invoices",
			ledger: "Customer Khata / Ledger Dues",
			deliveries: "Home Delivery & Pickup Sheets"
		},
		architectureSummaryTitle: "Planned Phase 8.14 Lifecycle",
		statusesLine: "Sale statuses",
		paymentMethodsLine: "Payment modes",
		counter: {
			sectionAria: "Walk-in POS counter catalog and billing preview",
			offlineNotice: "You are offline. Draft cart items remain saved for this session, and server billing totals will recalculate once reconnected.",
			viewOnlyCatalogNotice: "Your account has read-only POS catalog access. Counter billing preview requires POS sale creation permission.",
			priceChangedTitle: "Standard product rate updated",
			priceChangedBody: "One or more items in your draft bill now use updated server pricing effective today:",
			dismissBtn: "Dismiss",
			catalogTitle: "Counter Product Catalog",
			catalogSubtitle: "Tap a product to add its minimum quantity or increment by configured step units.",
			searchPlaceholder: "Search POS product name or code...",
			categoryFilterAria: "Filter POS products by category",
			loadingCatalog: "Loading POS counter catalog",
			catalogError: "Unable to load POS counter catalog.",
			emptyCatalogTitle: "No POS-eligible products found",
			emptyCatalogDesc: "Check your search filter or ensure products are active and enabled for walk-in POS sales.",
			rateMissing: "Rate missing",
			minLabel: "Min:",
			inBillQty: "In bill: {{qty}}",
			unpricedItemHint: "Set an active today rate in Products before billing.",
			addStepBtn: "Add +{{step}}",
			addToBillBtn: "Add to Bill",
			billPreviewTitle: "Draft Bill & Preview",
			clearBillBtn: "Clear Draft",
			customerHeading: "Customer",
			walkInMode: "Walk-in",
			registeredMode: "Registered",
			walkInOnlyRule: "Walk-in mode only",
			walkInLabelPlaceholder: "Optional walk-in note / name (e.g., Counter #1)",
			clearCustomerAria: "Change selected customer",
			changeCustomerBtn: "Change",
			searchCustomerPlaceholder: "Search customer name, code, mobile...",
			searchingCustomers: "Searching shop customers...",
			noMatchingCustomers: "No matching active or paused customers found.",
			emptyCartTitle: "Your counter draft bill is empty",
			emptyCartDesc: "Select milk, curd, paneer, ghee, or other products from the catalog to preview totals.",
			pricedPerUnit: "Priced per {{unit}}",
			removeItemAria: "Remove {{name}} from draft bill",
			decreaseQtyAria: "Decrease quantity for {{name}}",
			qtyInputAria: "Quantity for {{name}} in {{unit}}",
			increaseQtyAria: "Increase quantity for {{name}}",
			discountHeading: "Counter Discount",
			discountMaxHint: "Max {{percent}}%",
			discountsDisabledByShop: "Counter discounts are turned off in Shop POS Settings.",
			discountsPermissionRestricted: "Your account does not have permission to apply POS counter discounts.",
			discountNone: "None",
			discountFixed: "Fixed (₹)",
			discountPercent: "Percent (%)",
			discountFixedPlaceholder: "Enter discount in ₹ (e.g., 10 or 5.50)",
			discountPercentPlaceholder: "Enter discount % (e.g., 5)",
			discountValueAria: "Discount value",
			subtotalLabel: "Subtotal",
			discountLabel: "Applied Discount",
			totalPayableLabel: "Preview Total",
			calculatingShort: "Calculating...",
			refreshPreviewBtn: "Refresh Server Preview",
			previewOnlyDisclaimer: "Server-validated preview only. No sale, payment, invoice, or ledger entry is recorded in this step.",
			mobileBarItems: "{{count}} item(s) in draft bill",
			viewBillBtn: "View Bill",
			errors: {
				invalidQty: "Enter a valid positive quantity.",
				belowMin: "Minimum allowed quantity is {{min}}.",
				invalidStep: "Quantity must increase in steps of {{step}} from {{min}}.",
				invalidDiscountPercent: "Enter a valid percentage with up to 2 decimal places (0 to 100).",
				discountExceedsCap: "Discount cannot exceed the shop limit of {{percent}}%.",
				previewFailed: "Unable to calculate server billing preview."
			}
		},
		entitlement: {
			blockedNotice: "Platform Walk-in POS entitlement is {{status}}: {{reason}}",
			defaultBlockedReason: "This module is not active in your platform entitlements.",
			upcomingNotice: "Walk-in POS entitlement is scheduled to activate on {{date}}.",
			viewSubscriptionLink: "View Module Entitlements",
			platformModuleLine: "Platform entitlement: {{status}}",
			expiresShort: "Expires {{date}}"
		}
	},
	settings: {
		pageTitle: "Shop Settings",
		loadingLabel: "Loading shop settings",
		loadError: "Unable to load shop settings.",
		updateSuccess: "Shop settings updated successfully.",
		updateError: "Unable to update shop settings.",
		tabsAriaLabel: "Shop Settings Sections",
		tabs: {
			general: "General & Operations",
			documents: "Documents & Branding"
		},
		readOnlyBanner: "Your shop is currently in read-only mode ({{status}}). Settings cannot be modified until the subscription is renewed or reactivated.",
		sections: {
			businessContact: "Business & Contact Details",
			upiDetails: "UPI Details (For Future Monthly Receipts)",
			timingsShifts: "Timings & Delivery Shifts",
			billingFinance: "Billing, Invoicing & Finance Settings",
			posSettings: "Walk-in Sales & POS Settings"
		},
		fields: {
			shopName: "Shop Name",
			ownerName: "Owner Name",
			contactMobile: "Contact Mobile",
			whatsappNumber: "WhatsApp Business Number",
			whatsappPlaceholder: "10-digit WhatsApp number",
			contactEmail: "Contact Email",
			shopLogo: "Shop Logo",
			managedViaDocuments: "Managed via Documents & Branding tab",
			manageLogo: "Manage Logo",
			logoPlaceholder: "Upload securely in Documents & Branding tab",
			shopAddress: "Shop Address",
			locality: "Locality / Area",
			localityPlaceholder: "e.g., Kothrud, Sector 14",
			city: "City",
			state: "State",
			pinCode: "PIN Code",
			upiId: "UPI ID",
			upiIdPlaceholder: "yourshop@upi",
			upiDisplayName: "UPI Account Display Name",
			upiDisplayNamePlaceholder: "e.g., Kaveri Dairy Farm",
			businessOpeningTime: "Business Opening Time",
			businessClosingTime: "Business Closing Time",
			morningDeliveryEnabled: "Morning Delivery Enabled",
			morningStartTime: "Morning Start Time",
			eveningDeliveryEnabled: "Evening Delivery Enabled",
			eveningStartTime: "Evening Start Time",
			defaultDeliveryInstructions: "Default Delivery Instructions",
			defaultDeliveryInstructionsPlaceholder: "Default note shown to delivery staff when customer has no custom instructions",
			invoicePrefix: "Bill / Invoice Prefix",
			paymentReceiptPrefix: "Payment Receipt Prefix",
			expensePrefix: "Expense Prefix",
			defaultInvoiceDueDays: "Default Invoice Due Days (0–90)",
			defaultAllocationStrategy: "Default Payment Allocation Strategy",
			allocationOldestDueFirst: "Oldest Due First (FIFO)",
			allocationManual: "Manual Allocation Default",
			allowEmployeePaymentCollection: "Allow Delivery Employees to Collect Customer Payments (for permitted staff)",
			showPreviousBalanceOnInvoice: "Show Previous Balance & Advance Summary on Monthly Milk Bills",
			showPaymentInstructionsOnInvoice: "Show UPI & Bank Payment Instructions on Monthly Milk Bills",
			bankPaymentInstructions: "Bank / UPI Payment Instructions (for Bills)",
			bankPaymentInstructionsPlaceholder: "Optional bank account / payment note printed on customer bills",
			invoiceFooterNote: "Monthly Bill Footer Note",
			invoiceFooterNotePlaceholder: "e.g., Thank you for your patronage. Please pay by the 7th.",
			openPosOverview: "Open POS Overview",
			posGatePausedNote: "Platform walk-in POS rollout is currently paused. Saving rules now prepares your shop configuration without enabling counter checkout yet.",
			posEnabled: "Enable Walk-in POS Sales for This Shop",
			posAllowDiscounts: "Allow Counter Discounts (when permitted for staff)",
			posAllowCustomerAssociation: "Allow Linking Walk-in Sales to Registered Customers (Optional)",
			posAllowWalkInCredit: "Allow Walk-in Credit / Khata Sales",
			posReceiptPrefix: "POS Receipt Prefix",
			posMaxDiscountPercent: "Maximum Counter Discount (%)",
			posNotes: "POS Counter Notes (Optional)",
			posNotesPlaceholder: "Optional note for counter staff (for example, cash/UPI counter rules)"
		},
		posValidation: {
			invalidPrefix: "POS receipt prefix must be 2–12 letters, numbers, underscores, or hyphens.",
			invalidMaxDiscount: "Maximum POS discount must be between 0% and 100%.",
			unsafeNotes: "POS counter notes cannot include angle brackets (< or >)."
		},
		meta: {
			timezone: "Timezone",
			currency: "Currency",
			customerBilling: "Customer Billing",
			calendarMonthValue: "Calendar Month (28/29/30/31d)"
		},
		saveButton: "Save Shop Settings",
		branding: {
			loadingLabel: "Loading document branding settings",
			loadError: "Unable to load document branding settings.",
			saveSuccess: "Document branding settings saved. Future invoices will use this configuration.",
			saveError: "Unable to save document branding settings.",
			resetSuccess: "Document branding reset to DailyDoodh defaults (teal #00897B and dark slate #0F172A).",
			resetError: "Unable to reset document branding defaults.",
			uploadLogoSuccess: "Shop logo uploaded and optimized for A4 invoices.",
			uploadLogoError: "Unable to upload shop logo.",
			removeLogoSuccess: "Active shop logo removed. Historical invoices keep their original snapshotted logo.",
			removeLogoError: "Unable to remove shop logo.",
			invalidFileFormat: "Unsupported file format. Please choose a PNG, JPEG, or WebP image (SVG is not allowed).",
			fileTooLarge: "Logo file must be 1 MB or smaller.",
			invalidPrimaryColor: "Primary color must be a valid 6-digit hex color like #00897B.",
			invalidAccentColor: "Accent color must be a valid 6-digit hex color like #0F172A.",
			unsafeHtmlError: "{{label}} cannot include HTML tags, angle brackets (< or >), or script text.",
			labelsForSafety: {
				displayName: "Shop display name",
				tagline: "Business tagline",
				businessAddress: "Business address",
				invoiceFooterNote: "Custom invoice footer",
				termsAndConditions: "Terms and conditions"
			},
			logoTitle: "Shop Logo",
			logoHelper: "PNG, JPEG, or WebP up to 1 MB. Automatically optimized with metadata stripped.",
			uploadedLogoAlt: "Uploaded shop logo",
			activeLogoLabel: "Active logo:",
			noLogoPrefix: "No logo uploaded. Invoices show your shop initials monogram (",
			noLogoSuffix: ").",
			uploadInputAria: "Upload shop logo file",
			uploading: "Uploading...",
			replaceLogo: "Replace Logo",
			uploadLogo: "Upload Logo",
			removing: "Removing...",
			removeLogo: "Remove Logo",
			headerSectionTitle: "Header & Contact Details on Invoices",
			shopDisplayName: "Shop Display Name",
			shopDisplayNamePlaceholder: "Shop display name",
			businessTagline: "Business Tagline (Optional)",
			businessTaglinePlaceholder: "e.g., Farm-Fresh A2 Dairy Every Morning",
			contactNumberOnBills: "Contact Number on Bills",
			contactNumberPlaceholder: "10-digit mobile",
			whatsappNumber: "WhatsApp Number",
			whatsappPlaceholder: "10-digit WhatsApp number",
			businessAddressOnBills: "Business Address on Bills",
			brandColorsTitle: "Brand Colors",
			primaryBrandColor: "Primary Brand Color",
			primaryColorPickerAria: "Primary color picker",
			selectPrimaryColorAria: "Select primary color {{label}}",
			accentHeadingColor: "Accent Heading Color",
			accentColorPickerAria: "Accent color picker",
			selectAccentColorAria: "Select accent color {{label}}",
			footerTermsTitle: "Footer & Terms",
			customInvoiceFooter: "Custom Invoice Footer",
			customInvoiceFooterPlaceholder: "e.g., Thank you for supporting local dairy farmers. Please pay by the 7th.",
			termsAndConditions: "Terms and Conditions (Optional)",
			termsPlaceholder: "e.g., Empty glass bottles must be returned clean on the next delivery.",
			togglesTitle: "Invoice Presentation Toggles",
			togglesHelper: "Mandatory financial totals, invoice amounts, balances, and void status always remain visible.",
			toggles: {
				showLogo: "Show Shop Logo / Monogram on Invoices",
				showCustomerMobileAndAddress: "Show Customer Mobile & Address",
				showDeliverySummary: "Show Billing & Delivery Summary Box",
				showPoweredByDailyDoodh: "Show \"Powered by DailyDoodh\" Branding",
				showPreviousBalanceOnInvoice: "Show Previous Dues & Advance Summary",
				showPaymentInstructionsOnInvoice: "Show UPI & Bank Payment Instructions"
			},
			confirmResetText: "Reset display overrides, colors (#00897B / #0F172A), footer, terms, and toggles to defaults?",
			resetting: "Resetting...",
			confirmReset: "Confirm Reset",
			resetToDefaults: "Reset to Defaults",
			saveBrandingButton: "Save Branding Settings",
			presets: {
				dailyDoodhTeal: "DailyDoodh Teal",
				pineGreen: "Pine Green",
				dairyBlue: "Dairy Blue",
				indigo: "Indigo",
				warmAmber: "Warm Amber",
				berryRed: "Berry Red",
				darkSlate: "Dark Slate",
				charcoal: "Charcoal",
				deepForest: "Deep Forest",
				midnight: "Midnight",
				espresso: "Espresso"
			}
		},
		preview: {
			title: "Live Sample Invoice Preview",
			subtitle: "Updates dynamically as you edit before saving.",
			unsavedBadge: "Unsaved preview",
			logoPreviewAlt: "{{name}} logo preview",
			defaultShopName: "Shop",
			upiQrAlt: "Fixed shop UPI QR preview"
		},
		upiQr: {
			heading: "UPI Payment QR",
			subtitle: "Generate a fixed shop-specific UPI QR code without pre-filled amounts. Customers enter their payable amount manually.",
			activeBadge: "Active Fixed UPI QR",
			inactiveBadge: "QR Inactive",
			savedEnabled: "Fixed Shop UPI QR settings saved.",
			savedDisabled: "UPI QR settings saved (UPI QR is currently disabled).",
			saveError: "Unable to save UPI Payment QR settings.",
			missingUpiIdError: "Enter a valid shop UPI ID before enabling UPI QR.",
			invalidUpiFormatError: "Enter a valid UPI ID in handle@bank format (for example, kaveridairy@okicici) with no spaces.",
			unsafeTextError: "Payee name and payment instructions cannot contain HTML tags or angle brackets.",
			downloadError: "Unable to download UPI QR PNG.",
			clipboardError: "Clipboard copy is blocked in this browser context.",
			enableTitle: "Enable UPI QR",
			enableSubtitle: "Allows downloading, printing, and displaying your fixed shop UPI QR.",
			showOnInvoicesTitle: "Show QR on Monthly Invoices",
			showOnInvoicesSubtitle: "Shown only on unpaid or partially paid invoices (never on paid or void invoices).",
			shopUpiIdLabel: "Shop UPI ID",
			shopUpiIdPlaceholder: "e.g., gokuldairy@okicici",
			upiFormatHint: "Format: handle@bank (no spaces).",
			payeeDisplayNameLabel: "Payee Display Name",
			payeeDefaultsHint: "Defaults to {{name}} if left blank.",
			paymentInstructionsLabel: "Optional Payment Instructions",
			paymentInstructionsPlaceholder: "e.g., Mention customer code in UPI remarks and share payment confirmation.",
			unsavedHint: "Save changes to update your QR code and monthly invoice PDFs.",
			allSavedHint: "All UPI QR settings saved.",
			saveButton: "Save UPI QR Settings",
			cardBadge: "Scan & Pay · Fixed Shop QR",
			qrAlt: "UPI QR code for {{name}}",
			previewStaleNotice: "Preview reflects last saved UPI settings. Save to update QR.",
			enterManuallyHint: "Enter payable amount manually in any UPI app",
			downloadPng: "Download PNG",
			copiedUpiId: "Copied UPI ID",
			copyUpiId: "Copy UPI ID",
			printQr: "Print QR",
			noQrTitle: "No functional QR generated",
			noQrFallbackHint: "Turn on Enable UPI QR with a valid shop UPI ID and save to generate your fixed Scan & Pay QR."
		},
		whatsapp: {
			heading: "WhatsApp Sharing & Message Templates",
			subtitle: "Configure manual WhatsApp message templates for bills, receipts, reminders, and advance updates. Messages always open in a preview before launching WhatsApp.",
			saveSuccess: "WhatsApp sharing settings and message templates saved.",
			saveError: "Unable to save WhatsApp template settings.",
			maxLengthError: "Templates must be 1,000 characters or fewer.",
			unsafeHtmlError: "Templates cannot include HTML tags, angle brackets (< or >), or scripts.",
			unclosedBracesError: "Template contains unclosed {{token}} braces.",
			unsupportedPlaceholdersError: "Unsupported placeholder(s): {{list}}",
			includeUpiTitle: "Include UPI Payment Instructions in Bills & Reminders",
			includeUpiActiveHint: "Appends {{upiId}} ({{payee}}) when net dues are positive.",
			includeUpiMissingHint: "Add a valid Shop UPI ID in Fixed Shop UPI QR settings above to include UPI payment details.",
			placeholdersTitle: "Supported Placeholders (click to insert into selected template)",
			defaultButton: "Default",
			resetAllButton: "Reset All Templates to Defaults",
			savingButton: "Saving Templates...",
			saveButton: "Save WhatsApp Templates",
			templates: {
				monthlyInvoice: {
					label: "Monthly Invoice Bill",
					description: "Used when sharing an invoice PDF. Keeps original bill amount and current outstanding balance distinct."
				},
				paymentReceipt: {
					label: "Payment Receipt",
					description: "Used when sharing a posted payment receipt PDF with current balance & advance credit."
				},
				refundReceipt: {
					label: "Refund Receipt",
					description: "Used when sharing a posted customer refund receipt PDF."
				},
				outstandingReminder: {
					label: "Outstanding Payment Reminder",
					description: "Used when reminding customers who have an active net due balance."
				},
				advanceBalance: {
					label: "Advance Balance Notification",
					description: "Used when notifying customers who currently hold an unapplied advance balance."
				},
				accountStatement: {
					label: "Customer Account Statement",
					description: "Used when sharing a date-range account statement PDF along with period summary & closing balance."
				}
			}
		},
		modules: {
			posNotEntitledTitle: "Walk-in POS Platform Entitlement: {{status}}",
			posNotEntitledBody: "DailyDoodh Platform Admin must enable Walk-in POS for your shop before counter operations become active. You can review your entitlements on the Subscription & Plan page.",
			viewModuleAccessLink: "View Subscription & Modules →"
		}
	},
	staff: {
		shifts: {
			MORNING: "Morning",
			EVENING: "Evening",
			BOTH: "Both Shifts",
			BOTH_SHORT: "Both"
		},
		responsibilityHeading: "Operational Responsibilities",
		atLeastOneTrackError: "Select at least one operational responsibility (Home Delivery, Store Pickup, or Walk-in POS).",
		noTrackSelected: "Select at least one track",
		routeNotRequiredPickupOnly: "Delivery route assignment is not required for store pickup-only employees.",
		routeNotRequiredNonDelivery: "Delivery route assignment is not required when Home Delivery is not enabled for this employee.",
		tracks: {
			homeDelivery: "Home Delivery",
			storePickup: "Store Pickup",
			posSales: "Walk-in POS Sales"
		},
		responsibilities: {
			ALL: "All Responsibilities",
			HOME_DELIVERY_ONLY: "Home Delivery Only",
			STORE_PICKUP_ONLY: "Store Pickup Only",
			POS_ONLY: "Walk-in POS Only",
			HOME_DELIVERY_AND_STORE_PICKUP: "Home Delivery & Store Pickup",
			HOME_DELIVERY_AND_POS: "Home Delivery & Walk-in POS",
			STORE_PICKUP_AND_POS: "Store Pickup & Walk-in POS",
			ALL_OPERATIONS: "All Operations (Delivery, Pickup & POS)"
		},
		permissionGroups: {
			homeDelivery: "Home Delivery",
			storePickup: "Store Pickup",
			posSales: "Walk-in POS Sales",
			financial: "Financial"
		},
		modules: {
			notEntitledHint: "Module not active in platform entitlements",
			entitlementGateHint: "Available operational responsibilities reflect your shop’s active platform module entitlements.",
			preservedBlockedTag: "(Preserved in DB · Shop {{status}})",
			preservedNotice: "One or more assigned operational responsibilities are preserved in this employee’s database profile even though the corresponding shop module entitlement is currently inactive. Live access remains paused until Platform Admin restores the module."
		},
		list: {
			title: "Delivery Employees",
			readOnlyBanner: "Your subscription is currently in read-only mode. You can view employee records and export CSVs, but adding or editing staff is disabled until renewal.",
			headerTitle: "Delivery Team & Capacity",
			capacitySummaryPre: "{{active}} of {{limit}}",
			capacitySummaryPost: " active delivery employees used ({{remaining}} slots available)",
			exportCsv: "Export CSV",
			addEmployee: "Add Employee",
			limitReachedTitle: "Active delivery employee limit reached ({{active}} of {{limit}})",
			limitReachedBody: "You can still edit existing employees, manage permissions, or deactivate staff. To add another active employee, upgrade your subscription plan.",
			upgradePlan: "Upgrade Plan",
			searchPlaceholder: "Search name, EMP code, mobile...",
			filterStatusAria: "Filter by employee status",
			allStatuses: "All Statuses",
			filterShiftAria: "Filter by shift",
			allShifts: "All Shifts",
			filterResponsibilityAria: "Filter by operational responsibility",
			loading: "Loading employees",
			loadError: "Unable to load employees.",
			exportError: "Unable to export employees CSV.",
			emptyTitle: "No delivery employees yet",
			emptyDescription: "Create login accounts for your delivery team with least-privilege permissions and route assignments.",
			table: {
				code: "Code",
				employeeName: "Employee Name",
				mobile: "Mobile",
				shift: "Shift",
				customers: "Customers",
				routes: "Routes",
				joiningDate: "Joining Date",
				status: "Status",
				actions: "Actions",
				callTitle: "Call employee",
				manage: "Manage"
			},
			card: {
				shiftLabel: "Shift: {{shift}}",
				assignedCustomers: "Assigned Customers:",
				joinedLabel: "Joined: {{date}}",
				manageEmployee: "Manage Employee"
			},
			addModal: {
				title: "Add Delivery Employee",
				subtitle: "Employee will be required to change their temporary password on first login.",
				fullNameLabel: "Full Name *",
				loginMobileLabel: "Login Mobile Number *",
				mobilePlaceholder: "10-digit Indian mobile",
				preferredShiftLabel: "Preferred Shift *",
				joiningDateLabel: "Joining Date *",
				whatsappLabel: "WhatsApp Number (Optional)",
				whatsappPlaceholder: "Defaults to mobile",
				emailLabel: "Email (Optional)",
				localityLabel: "Locality (Optional)",
				addressLabel: "Address (Optional)",
				assignedRoutesLabel: "Assigned Routes (Optional)",
				autoGenPasswordLabel: "Generate secure temporary password automatically (shown once)",
				initialPasswordLabel: "Initial Temporary Password *",
				initialPasswordPlaceholder: "Minimum 8 characters",
				passwordMinLengthError: "Initial password must be at least 8 characters.",
				permissionsTitle: "Permissions (Least-Privilege Defaults)",
				permissions: {
					canHandleHomeDelivery: "Handle home delivery",
					canViewAssignedCustomers: "View assigned customers",
					canMarkDelivery: "Mark daily delivery",
					canUpdateDeliveredQuantity: "Adjust delivered quantity",
					canRecordCustomerCancellation: "Record customer skip/cancel",
					canAddExtraDeliveryItems: "Add extra items on route",
					canUndoOwnDelivery: "Undo own mark (15 min)",
					canBulkMarkDelivery: "Bulk mark deliveries",
					canHandleStorePickup: "Handle store pickups",
					canViewPickupQueue: "View scheduled pickup queue",
					canConfirmStorePickup: "Confirm store pickup collection",
					canAdjustPickupQuantity: "Adjust pickup quantity",
					canAddExtraPickupItems: "Add extra pickup items",
					canMarkPickupNotCollected: "Mark pickup not collected",
					canHandlePosSales: "Handle walk-in POS sales",
					canViewPosCatalog: "View POS standard product catalog",
					canCreatePosSale: "Create walk-in POS sales",
					canApplyPosDiscount: "Apply POS counter discounts",
					canCancelPosSale: "Cancel walk-in POS sales",
					canRefundPosSale: "Process POS sale refunds",
					canAccessPosReceipts: "Access POS customer receipts",
					canCollectPayment: "Collect payment (Phase 5)",
					canViewAssignedCustomerBalance: "View assigned customer balance"
				},
				advancedToggleLabel: "Optional contact details, joining date & detailed permissions",
				creating: "Creating...",
				createButton: "Create Employee Login",
				createError: "Unable to create delivery employee."
			},
			credentialsModal: {
				title: "Employee Account Created",
				bodyBefore: "Share these login details privately with ",
				bodyAfter: ". For security, the temporary password is shown only once and cannot be retrieved later.",
				loginMobileLabel: "Login Mobile: ",
				tempPasswordLabel: "Temporary Password: ",
				copied: "Copied",
				copy: "Copy",
				savedButton: "I Have Saved This Password"
			}
		},
		detail: {
			defaultTitle: "Employee Details",
			backToEmployees: "Back to Employees",
			loading: "Loading employee details",
			loadError: "Unable to load employee.",
			joinedLabel: "Joined {{date}}",
			assignedCustomersLabel: "Assigned Customers:",
			lastLoginLabel: " · Last login: {{date}}",
			neverLoggedIn: " · Never logged in yet",
			resetPassword: "Reset Password",
			deactivate: "Deactivate",
			reactivateEmployee: "Reactivate Employee",
			tabs: {
				profile: "Profile & Permissions",
				customers: "Assigned Customers ({{count}})",
				leaves: "Leaves & Coverage",
				history: "Audit & Assignment History"
			},
			profile: {
				heading: "Employee Information",
				fullName: "Full Name",
				loginMobile: "Login Mobile",
				preferredShift: "Preferred Shift",
				joiningDate: "Joining Date",
				whatsapp: "WhatsApp Number",
				email: "Email",
				address: "Locality / Address",
				assignedRoutes: "Assigned Delivery Routes",
				saveProfile: "Save Profile",
				updateSuccess: "Employee profile updated.",
				updateError: "Unable to update employee profile."
			},
			permissions: {
				heading: "Backend-Enforced Permissions",
				description: "Delivery action flags enforce least-privilege access on today's delivery sheet. Payment flags prepare Phase 5 access.",
				items: {
					canHandleHomeDelivery: "Can manage home delivery operations",
					canViewAssignedCustomers: "Can view assigned customers & addresses",
					canMarkDelivery: "Can mark daily delivery",
					canUpdateDeliveredQuantity: "Can adjust delivered quantity",
					canRecordCustomerCancellation: "Can record customer holiday/cancellation",
					canAddExtraDeliveryItems: "Can add extra delivery items on route",
					canUndoOwnDelivery: "Can undo own delivery within 15 minutes",
					canBulkMarkDelivery: "Can bulk mark assigned deliveries",
					canHandleStorePickup: "Can manage store pickup counter operations",
					canViewPickupQueue: "Can view shop scheduled pickup queue",
					canConfirmStorePickup: "Can confirm customer store pickup collection",
					canAdjustPickupQuantity: "Can adjust collected pickup quantity",
					canAddExtraPickupItems: "Can add extra items during store pickup",
					canMarkPickupNotCollected: "Can mark scheduled pickup as not collected",
					canHandlePosSales: "Can manage walk-in POS counter operations",
					canViewPosCatalog: "Can view standard-rate POS product catalog",
					canCreatePosSale: "Can create walk-in POS sales",
					canApplyPosDiscount: "Can apply counter discounts within shop limits",
					canCancelPosSale: "Can cancel walk-in POS sales",
					canRefundPosSale: "Can process walk-in POS refunds",
					canAccessPosReceipts: "Can generate and access POS sale receipts",
					canCollectPayment: "Can collect customer payments (Phase 5)",
					canViewAssignedCustomerBalance: "Can view assigned customer opening balance"
				},
				updating: "Updating...",
				savePermissions: "Save Permissions",
				updateSuccess: "Employee permissions updated.",
				updateError: "Unable to update permissions."
			},
			customersTab: {
				heading: "Customers Assigned to {{name}}",
				loading: "Loading assigned customers",
				empty: "No customers are currently assigned to this employee."
			},
			historyTab: {
				heading: "Assignment & Security Audit History",
				loading: "Loading employee history",
				reassignmentLabel: "Customer reassignment ({{reason}})",
				transferFallback: "Transfer"
			},
			deactivateModal: {
				title: "Deactivate {{name}}",
				warningTitle: "Immediate Session Revocation & Slot Release",
				warningBody: "Deactivating revokes all active login sessions immediately, preserves historical records, and releases 1 employee plan slot. Customers are never deactivated when staff leave.",
				hasCustomersPrompt: "This employee has {{count}} assigned customer(s). Choose how to handle them:",
				reassignOption: "Reassign all to another active employee",
				selectReplacementPlaceholder: "Select replacement employee...",
				unassignOption: "Move customers to Unassigned state",
				reasonLabel: "Reason (Optional)",
				reasonPlaceholder: "e.g. Left job",
				deactivating: "Deactivating...",
				confirmDeactivate: "Confirm Deactivate",
				selectReplacementError: "Select an active employee to receive reassigned customers.",
				deactivatedSuccess: "Employee deactivated.",
				reassignedCountSuffix_one: " Updated {{count}} customer assignment.",
				reassignedCountSuffix_other: " Updated {{count}} customer assignments.",
				reactivatedSuccess: "Employee reactivated. Note: previous customer assignments are not automatically restored.",
				statusError: "Unable to update employee status."
			},
			resetModal: {
				title: "Reset Employee Password",
				subtitle: "Previous sessions will be invalidated immediately and the employee must change this temporary password on next sign-in.",
				autoGenerateLabel: "Generate strong temporary password automatically",
				customPlaceholder: "Enter temporary password (min 8 chars)",
				resetButton: "Reset Password",
				resetError: "Unable to reset employee password.",
				generatedTitle: "Temporary Password Generated",
				generatedSubtitle: "Share this temporary password privately. It is shown only once."
			}
		},
		leaves: {
			heading: "Employee Leaves & Temporary Route Coverage",
			subtitle: "Schedule planned/sick/emergency leaves or weekly offs and assign temporary replacement staff without overwriting permanent customer assignments.",
			scheduleLeave: "Schedule Leave",
			showingCount_one: "Showing {{count}} leave record",
			showingCount_other: "Showing {{count}} leave records",
			filterAria: "Filter employee leaves by status",
			filterAll: "All Statuses",
			filterScheduled: "Scheduled / Active",
			filterCancelled: "Cancelled",
			loading: "Loading employee leaves",
			loadError: "Unable to load leaves.",
			emptyTitle: "No employee leaves recorded",
			emptyDescription: "Schedule a planned leave, sick leave, or weekly off to manage temporary route coverage.",
			reasonPrefix: "Reason:",
			notePrefix: " · Note: {{notes}}",
			uncoveredWarning: "Some customer stops during this leave lack replacement coverage.",
			assignCoverage: "Assign Coverage",
			assignmentsTitle: "Temporary Coverage Assignments",
			scopeAllAssigned: "All Assigned Customers",
			scopeRoute: "Route: {{name}}",
			scopeRouteFallback: "Route",
			scopeCustomer: "Customer: {{name}}",
			scopeCustomerFallback: "Customer",
			unassigned: "Unassigned",
			cancelledTag: "(Cancelled)",
			updateReplacement: "Update Replacement",
			cancelCoverage: "Cancel Coverage",
			auditHistory: "Audit History",
			assignOrUpdateCoverage: "Assign / Update Coverage",
			editLeave: "Edit Leave",
			endEarly: "End Early",
			cancelLeave: "Cancel Leave",
			strategies: {
				heading: "Replacement Coverage Strategy",
				SINGLE_EMPLOYEE: "Single Replacement Employee",
				PER_ROUTE: "Assign Replacement Per Route",
				PER_CUSTOMER: "Assign Replacement Per Customer",
				SPLIT_EMPLOYEES: "Split / Custom Rules",
				UNASSIGNED: "Leave Uncovered (Unassigned Flag)",
				selectReplacementLabel: "Select Replacement Employee",
				selectActivePlaceholder: "Select active employee...",
				custCountShort: "({{count}} cust)",
				noRoutesMessage: "No route-grouped customers found. Use Single Employee or Per Customer.",
				leaveUnassigned: "Leave Unassigned",
				unavailableSuffix: " (Unavailable)",
				noRoute: "No route",
				scopeAllOption: "All Assigned Customers",
				scopeRouteOption: "Specific Route",
				scopeCustomerOption: "Specific Customer",
				selectRoutePlaceholder: "Select route...",
				selectCustomerPlaceholder: "Select customer...",
				addSplitRule: "+ Add Split Rule"
			},
			formModal: {
				editTitle: "Edit Employee Leave",
				scheduleTitle: "Schedule Employee Leave",
				leaveTypeLabel: "Leave Type",
				applicableShiftLabel: "Applicable Shift",
				shiftAll: "All Shifts",
				shiftMorningOnly: "Morning Shift Only",
				shiftEveningOnly: "Evening Shift Only",
				startDateLabel: "Start Date",
				endDateLabel: "End Date (Inclusive)",
				reasonLabel: "Reason (Required)",
				reasonPlaceholder: "e.g. Family function",
				notesLabel: "Notes (Optional)",
				previewTitle: "Leave Impact Preview",
				leaveDays: "Leave Days: {{count}}",
				assignedCustomers: "Assigned Customers: {{count}}",
				scheduledVisitsAffected: "Scheduled Visits Affected: {{count}}",
				pendingStopsToday: "Pending Stops Today: {{count}}",
				completedStopsToday: "Completed Stops Today: {{count}}",
				affectedRoutes: "Affected Routes: {{count}}",
				overlapWarning: "Overlapping leave exists ({{start}} → {{end}}).",
				calculating: "Calculating...",
				refreshPreview: "Refresh Preview",
				previewImpact: "Preview Impact",
				confirmAndUpdate: "Confirm & Update",
				confirmLeaveCoverage: "Confirm Leave & Coverage"
			},
			coverageModal: {
				title: "Assign Replacement Coverage ({{start}} → {{end}})",
				loading: "Loading affected routes and available replacements",
				saveCoverage: "Save Coverage"
			},
			editAssignmentModal: {
				title: "Update Temporary Replacement",
				replacementLabel: "Replacement Employee",
				reasonLabel: "Reason (Optional)",
				saveReplacement: "Save Replacement"
			},
			endEarlyModal: {
				title: "End Leave Early",
				newFinalDateLabel: "New Final Date (Inclusive)",
				reasonLabel: "Reason",
				defaultReason: "Returned early",
				confirmButton: "Confirm End Early"
			},
			cancelModal: {
				title: "Cancel Employee Leave",
				body: "Cancelling this leave cancels its active temporary coverage assignments and restores pending stops back to {{name}}.",
				reasonPlaceholder: "Cancellation reason (optional)",
				keepLeave: "Keep Leave",
				confirmCancel: "Confirm Cancel"
			},
			auditModal: {
				title: "Leave Audit Trail",
				loading: "Loading leave audit events"
			},
			messages: {
				previewLoadError: "Unable to load coverage preview.",
				selectReplacementError: "Select an active replacement employee.",
				previewError: "Unable to preview employee leave.",
				reasonRequired: "Please provide a leave reason.",
				previewRequired: "Preview leave impact before saving.",
				updated: "Employee leave updated.",
				scheduled: "Employee leave scheduled and temporary coverage applied.",
				saveError: "Unable to save employee leave.",
				coveragePreviewNotReady: "Coverage preview not ready.",
				coverageUpdated: "Temporary replacement coverage updated and reconciled.",
				coverageError: "Unable to assign replacement coverage.",
				assignmentUpdated: "Temporary assignment updated.",
				assignmentUpdateError: "Unable to update assignment.",
				assignmentCancelled: "Temporary coverage assignment cancelled.",
				assignmentCancelError: "Unable to cancel assignment.",
				endedEarly: "Employee leave ended early.",
				endEarlyError: "Unable to end leave early.",
				leaveCancelled: "Employee leave cancelled and original assignments restored.",
				cancelError: "Unable to cancel leave."
			}
		}
	},
	subscription: {
		pageTitle: "Subscription & Plan",
		loadingLabel: "Loading subscription details",
		loadError: "Unable to load subscription details.",
		banners: {
			suspendedTitle: "Subscription Suspended",
			expiredTitle: "Subscription Expired — Read-Only Access Active",
			graceTitle: "Grace Period Active ({{days}} day(s) remaining)",
			renewalTitle: "Renewal Approaching ({{days}} day(s) left)",
			expiredHint: "Your historical customers, deliveries, invoices, and statements remain readable and exportable. Renew below to resume daily deliveries and billing."
		},
		overview: {
			currentPlanLabel: "Current Plan",
			planHeading: "{{name}} Plan",
			perMonth: "/ month",
			trialStarted: "Trial Started",
			currentPeriodEnds: "Current Period Ends",
			trialEnds: "Trial Ends",
			gracePeriodEnds: "Grace Period Ends",
			upgradeOrRenewBtn: "Upgrade / Renew",
			includedModulesLabel: "Included Modules",
			monthlyAmountLabel: "Monthly Amount",
			renewalDateLabel: "Renewal Date",
			paymentStatusLabel: "Payment Status",
			pendingPaymentsCount: "{{count}} Pending Verification",
			freeTrialStatus: "Free Trial Active",
			noPendingPayments: "Paid / Up to Date",
			scheduledModulesNote: "Starts {{date}}: {{modules}}",
			endingModulesNote: "Ends {{date}}: {{modules}}"
		},
		sections: {
			breakdownUsageTitle: "Pricing Breakdown, Modules & Plan Capacity",
			breakdownUsageSubtitle: "Per-module charges, complimentary grants, and customer/employee limits",
			currentPricingDetails: "Current Monthly Pricing Breakdown",
			historyTitle: "Payment Submissions & Subscription History",
			historySubtitle: "{{payments}} payment(s) · {{events}} lifecycle event(s)"
		},
		quote: {
			stepSelectPlanAndModules: "Select your plan tier, modules, and billing duration.",
			selectModulesHeading: "Select Business Modules",
			selectModulesHint: "Pricing automatically applies configured module rates and eligible bundle discounts.",
			previewTitle: "Server-Verified Subscription Quotation",
			refreshBtn: "Refresh Quotation",
			calculating: "Calculating server quotation...",
			loadError: "Unable to calculate subscription quotation.",
			unconfiguredShort: "Contact Support",
			bundleDiscount: "Bundle Discount",
			netMonthlyLabel: "Monthly Subscription Rate",
			totalPayableLabel: "Total Payable ({{months}} mo)",
			effectiveDateLabel: "Effective Date",
			nextRenewalLabel: "Next Renewal Date",
			midCycleNotice: "Your current paid modules stay active until the end of this billing period. Selected plan or module changes will take effect on the renewal date shown above.",
			unconfiguredModuleNotice: "Pricing for {{modules}} is not configured for self-serve on this plan yet. Please contact DailyDoodh support to enable it."
		},
		capacity: {
			heading: "Plan Usage & Capacity",
			customersLabel: "Active & Paused Customers",
			overCustomerLimit: "Over plan limit after downgrade. Existing customers remain safe; new additions or reactivations are paused.",
			remainingCustomers: "{{count}} customer slot(s) remaining. Inactive customers keep full history without using quota.",
			employeesLabel: "Active Delivery Employees",
			overEmployeeLimit: "Over employee limit after downgrade. Existing staff remain intact; new additions are blocked.",
			remainingEmployees: "{{count}} employee slot(s) remaining."
		},
		plans: {
			heading: "Plans & Renewal Options",
			subtitle: "Select a plan and duration to view your renewal amount and pay via UPI.",
			durationLabel: "Duration",
			monthsOption_one: "{{count}} Month",
			monthsOption_other: "{{count}} Months",
			currentPlanBadge: "Current Plan",
			upgradeBadge: "Upgrade",
			downgradeBadge: "Downgrade",
			switchBadge: "Switch Plan",
			perMoShort: "/ mo",
			preservedRateNote: "Existing shop rate preserved (list: {{rate}}/mo)",
			customersQuotaLabel: "Customers:",
			employeesQuotaLabel: "Delivery Employees:",
			downgradeWarning: "Current active usage exceeds this plan’s limit. Existing records stay preserved, but new additions will be blocked after switching.",
			selectedForPayment: "Selected for Payment",
			selectPlan: "Select Plan"
		},
		upiPayment: {
			selectPlanError: "Select a subscription plan first.",
			replaySuccess: "This payment reference was already recorded and is awaiting Super Admin verification.",
			submitSuccess: "Payment reference submitted successfully. Your plan will activate as soon as Super Admin verifies the UTR.",
			submitError: "Unable to submit payment reference.",
			payViaPlatformUpi: "Pay via Platform UPI",
			qrAlt: "DailyDoodh Platform Subscription UPI QR",
			platformUpiIdLabel: "Platform UPI ID",
			copiedBtn: "Copied",
			copyBtn: "Copy",
			payeeNameLabel: "Payee Name",
			openUpiAppBtn: "Open UPI App to Pay",
			exactAmountLabel: "Exact Amount ({{months}} mo · {{plan}})",
			submitUtrHeading: "Submit UTR / Payment Reference",
			submitUtrIntroPrefix: "After completing the UPI transfer for ",
			submitUtrIntroSuffix: ", enter your 12-digit UTR or bank transaction reference below. Subscriptions activate only after Super Admin verification.",
			utrInputLabel: "UTR / Transaction Reference *",
			utrPlaceholder: "e.g. 432198765432",
			paidDateLabel: "Payment Date (IST)",
			notesLabel: "Notes (Optional)",
			notesPlaceholder: "UPI app name or sender note",
			verificationNote: "Manual verification protects against duplicate UTRs",
			submitBtn: "Submit Payment for Verification",
			suspendedContactTitle: "Account Suspended — Contact Support",
			supportRenewalTitle: "Contact DailyDoodh Support for Renewal",
			suspendedContactBody: "Self-serve renewals are disabled while this shop is suspended.",
			supportRenewalBody: "Manual UPI payment instructions are not currently published. Contact support to renew or switch plans."
		},
		history: {
			paymentHistoryHeading: "Subscription Payment History",
			noPayments: "No subscription payments submitted yet.",
			colDateUtr: "Date & UTR",
			colPlan: "Plan",
			colAmount: "Amount",
			colStatus: "Status",
			rejectionReason: "Reason: {{reason}}",
			monthsShort: "{{count}} mo",
			lifecycleHeading: "Subscription History",
			noEvents: "No subscription lifecycle events recorded yet.",
			snapshotSummary: "{{plan}} · {{price}}/mo · {{cust}} cust / {{emp}} emp"
		},
		modules: {
			heading: "Platform Module Entitlements",
			subtitle: "Active, scheduled, and complimentary business modules assigned to your shop by DailyDoodh Platform Admin.",
			legacyDefaultBadge: "Legacy Default (Delivery Only)",
			complimentaryBadge: "Complimentary",
			sourceLabel: "Grant Source",
			effectiveFromLabel: "Effective From",
			expiresAtLabel: "Expires On",
			upcomingNotice: "Scheduled activation on {{date}}",
			continuityNote: "If any module expires or is restricted, all existing invoices, customer dues, payments, refunds, ledger history, and reports remain fully accessible.",
			planModulesPrefix: "Default modules:"
		}
	},
	subscriptions: {
		fulfilment: {
			sectionTitle: "Fulfilment mode",
			modeHomeDelivery: "Home Delivery",
			modeStorePickup: "Store Pickup",
			modeHybrid: "Hybrid",
			shortDelivery: "Home",
			shortPickup: "Pickup",
			activationGateNotice: "Store pickup and hybrid subscription activation remains gated until billing integration is enabled. You can still preview how schedules resolve.",
			moduleEntitlementNotice: "Available fulfilment modes reflect your shop’s active platform module entitlements (Hybrid requires both Home Delivery and Store Pickup).",
			defaultModeLabel: "Default mode",
			morningDefaultLabel: "Morning default",
			eveningDefaultLabel: "Evening default",
			useDefaultOption: "Use default",
			weekdayGridHint: "Tap a day to toggle between Home Delivery and Store Pickup:",
			showPreview: "Preview 14 days",
			hidePreview: "Hide preview",
			previewTitle: "Upcoming 14-day schedule",
			previewCounts: "{{delivery}} delivery · {{pickup}} pickup · {{suppressed}} off",
			previewLoading: "Calculating schedule preview…",
			previewError: "Could not calculate schedule preview.",
			previewEmpty: "No scheduled occurrences in this 14-day window.",
			previewSuppressed: "Skipped / Holiday",
			overrideTag: "Temporary",
			tempSwitchButton: "Temp. switch",
			tempSwitchShort: "Switch mode",
			tempModalTitle: "Temporary fulfilment switch",
			tempModalSubtitle: "Override Home Delivery or Store Pickup for specific dates.",
			tempSwitchToLabel: "Switch scheduled items to",
			tempHomeReadinessHint: "Requires a customer delivery address, assigned route, and active employee coverage for the selected dates.",
			tempScopeLabel: "Applies to",
			tempScopeAll: "All subscriptions",
			tempScopeOne: "Specific subscription",
			tempSubscriptionLabel: "Subscription",
			tempShiftLabel: "Shift",
			shiftAll: "All shifts",
			shiftMorning: "Morning",
			shiftEvening: "Evening",
			tempStartDate: "Start date",
			tempEndDate: "End date (inclusive)",
			tempReasonLabel: "Reason",
			tempReasonPlaceholder: "e.g. Customer collecting from shop while travelling",
			tempNotesLabel: "Notes (optional)",
			tempAutoResumeNote: "The original subscription schedule automatically resumes the day after the end date.",
			tempSaveButton: "Save temporary switch",
			tempSaving: "Saving…",
			tempErrorFallback: "Could not save temporary fulfilment switch.",
			tempCancelReason: "Cancelled by shop owner",
			tempCancelError: "Could not cancel temporary fulfilment switch.",
			tempReasonRequired: "Enter a short reason (at least 2 characters).",
			tempDateRangeError: "End date cannot be earlier than start date.",
			tempSubscriptionRequired: "Select a subscription.",
			tempActiveListTitle: "Scheduled temporary switches",
			tempActiveListEmpty: "No upcoming temporary fulfilment switches."
		},
		overview: {
			title: "Customer Milk Subscriptions",
			headerTitle: "All Customer Subscription Lines",
			headerSubtitle: "Filter recurring milk and dairy schedules across customers, products, routes, and assigned staff.",
			dailyForecast: "Daily Forecast",
			searchPlaceholder: "Search customer, code, SUB-...",
			filterProductAria: "Filter by product",
			allProducts: "All Products",
			filterEmployeeAria: "Filter by employee",
			allEmployees: "All Employees",
			filterRouteAria: "Filter by route",
			allRoutes: "All Routes",
			filterShiftAria: "Filter by shift",
			allShifts: "All Shifts",
			filterFrequencyAria: "Filter by frequency",
			allFrequencies: "All Frequencies",
			filterStatusAria: "Filter by status",
			allStatuses: "All Statuses",
			loading: "Loading customer subscriptions",
			loadError: "Unable to load subscriptions.",
			emptyTitle: "No matching subscriptions",
			emptyDescription: "Open a customer profile from Customers to add recurring milk or dairy subscriptions.",
			goToCustomers: "Go to Customers",
			table: {
				customer: "Customer",
				product: "Product",
				qtyShift: "Qty / Shift",
				frequency: "Frequency",
				rate: "Rate",
				staffRoute: "Staff / Route",
				status: "Status",
				profile: "Profile",
				manage: "Manage"
			},
			fallbacks: {
				customer: "Customer",
				product: "Product",
				notSet: "Not set",
				rateNotSet: "Rate not set",
				unassigned: "Unassigned",
				noRoute: "No route"
			},
			manageSchedule: "Manage Schedule →",
			paginationSummary: "Page {{page}} of {{totalPages}} ({{total}} subscriptions)",
			previous: "Previous",
			next: "Next"
		},
		tab: {
			headerTitle: "Recurring Milk & Dairy Subscriptions",
			headerSubtitle: "Configure one product and shift per line with effective-dated rate and revision history.",
			addSubscription: "Add Subscription",
			customerStatusPrefix: "Customer status is currently ",
			pausedNotice: " Daily forecasts exclude paused customers until resumed.",
			inactiveNotice: " Inactive customers cannot start new subscriptions or receive deliveries until reactivated.",
			loading: "Loading customer subscriptions",
			loadError: "Unable to load customer subscriptions.",
			emptyTitle: "No milk subscriptions yet",
			emptyDescription: "Add a recurring milk or dairy schedule for this customer to generate daily requirements and monthly estimates.",
			addFirstSubscription: "Add First Subscription",
			productsLoadError: "Unable to load products.",
			card: {
				quantity: "Quantity",
				frequency: "Frequency",
				applicableRate: "Applicable Rate",
				rateNotSet: "Rate Not Set",
				customerFixed: "Customer Fixed",
				standardRate: "Standard Rate",
				estLabel: "Est. ({{month}})",
				daysCount: "{{count}} days",
				startedLabel: "Started: {{date}}",
				revFrom: " · Rev #{{num}} from {{date}}"
			},
			actions: {
				history: "History",
				edit: "Edit",
				pause: "Pause",
				resume: "Resume",
				stop: "Stop"
			},
			statusModal: {
				pauseTitle: "Pause Subscription",
				stopTitle: "Stop Subscription Permanently",
				resumeTitle: "Resume Subscription",
				stoppedWarning: "Stopping a subscription permanently ends this schedule line from the effective date. Historical revisions remain intact; to restart later, create a new subscription.",
				effectiveDateLabel: "Effective Date *",
				reasonNotesLabel: "Reason / Notes",
				updating: "Updating...",
				confirmPause: "Confirm Pause",
				stopSubscription: "Stop Subscription",
				resumeSubscription: "Resume Subscription",
				updateError: "Unable to update subscription status.",
				noActionSelected: "No action selected.",
				defaultReasonPaused: "Temporarily paused",
				defaultReasonStopped: "Customer discontinued product",
				defaultReasonResumed: "Subscription resumed"
			}
		},
		formModal: {
			titleEdit: "Edit {{code}} Schedule",
			titleCreate: "Add Recurring Subscription",
			subtitleEdit: "{{name}} · Creates a new effective-dated revision",
			subtitleCreate: "{{name}} · One shift per schedule line",
			loadingProductsBanner: "Loading shop dairy products...",
			productsLoadErrorPrefix: "Unable to load shop products: {{error}}",
			noProductsTitle: "No active products available",
			noProductsBody: "Create an active dairy product first before adding a recurring customer subscription.",
			goToProducts: "Go to Products",
			fields: {
				productLabel: "Product *",
				loadingProductsOption: "Loading products...",
				noActiveProductsOption: "No active products",
				noStandardRate: "No standard rate",
				deliveryShiftLabel: "Delivery Shift *",
				shiftHelper: "Need both morning & evening? Create two separate subscriptions.",
				deliveryQtyLabel: "Delivery Quantity ({{unit}}) *",
				qtyPlaceholder: "e.g., 1.5",
				minLabel: "Min:",
				stepLabel: "Step:",
				exactLabel: "Exact:",
				frequencyLabel: "Delivery Frequency *",
				selectDeliveryDaysLabel: "Select Delivery Days *",
				intervalDaysLabel: "Deliver Every N Days (2–90) *",
				anchorDateLabel: "Recurrence Anchor Date",
				altDayAnchorDateLabel: "Alternate-Day Cycle Anchor Date",
				pricingModeLabel: "Pricing Mode *",
				standardRateOption: "Standard Product Rate",
				notSetParens: "(Not Set)",
				customerFixedOption: "Customer Fixed Rate (₹ Override)",
				customRateLabel: "Custom Rate in ₹ per {{unit}} *",
				customRateUnitFallback: "unit",
				customRatePlaceholder: "e.g., 58",
				effectiveFromLabel: "Effective From Date *",
				startDateLabel: "Start Date *",
				endDateLabel: "End Date Exclusive (Optional)",
				notesLabel: "Subscription Notes",
				notesPlaceholder: "Optional delivery note",
				auditReasonLabel: "Audit Reason"
			},
			estimate: {
				title: "Estimated Monthly Charges Preview ({{month}} · {{days}} days)",
				rateMissing: "Rate Missing",
				scheduledDays: "Scheduled days: {{count}}",
				expectedQty: "Expected qty:",
				rate: "Rate:",
				notConfigured: "Not configured",
				missingRateWarning: "This product does not currently have an active standard rate. You can still save the subscription, configure a standard rate, or choose Customer Fixed Rate above.",
				manageProductRates: "Manage Product Rates"
			},
			validation: {
				selectActiveProduct: "Select an active product.",
				minQuantity: "Quantity must be at least {{min}}.",
				stepQuantity: "Quantity must increase in steps of {{step}} from {{min}}.",
				validStartDate: "Select a valid start/effective date.",
				validEndDate: "End date must be a valid date.",
				endDateAfterStart: "End date must be strictly after the start/effective date.",
				selectWeekday: "Select at least one weekday.",
				intervalDaysRange: "Interval days must be between 2 and 90."
			},
			defaultReasons: {
				edit: "Updated recurring subscription schedule",
				create: "Initial milk subscription",
				submitEditFallback: "Subscription updated",
				submitCreateFallback: "Subscription created"
			},
			saveError: "Unable to save subscription.",
			saving: "Saving...",
			saveRevision: "Save Schedule Revision",
			createSubscription: "Create Subscription"
		},
		historyModal: {
			title: "{{code}} Revision & Audit History",
			subtitle: "{{product}} · Preserved effective-dated timeline",
			loading: "Loading revision history",
			loadError: "Unable to load subscription history.",
			revisionsTitle: "Schedule Revisions ({{count}})",
			noRevisions: "No revisions recorded.",
			revisionNum: "Revision #{{num}} · {{status}}",
			beforeDate: "before {{date}}",
			ongoing: "Ongoing",
			baseQuantityFallback: "{{qty}} base",
			pricingPrefix: "Pricing:",
			customerFixed: "Customer Fixed ({{rate}})",
			standardRate: "Standard Product Rate",
			reasonPrefix: "Reason: {{reason}}",
			auditTitle: "Audit Log ({{count}})",
			noAudit: "No audit entries recorded."
		},
		exceptions: {
			headerTitle: "Customer Vacations, Skips & Temporary Delivery Changes",
			headerSubtitle: "Schedule temporary vacations, single-date skips, quantity overrides, or planned extra milk without altering permanent subscription plans.",
			buttons: {
				vacation: "Schedule Vacation",
				skipDelivery: "Skip Delivery",
				tempQtyChange: "Temp Qty Change",
				extraMilk: "Extra Milk"
			},
			statusStrip: {
				todayVacationStatus: "Today's Vacation Status",
				onVacation: "On Vacation ({{start}} to {{end}})",
				deliveringNormally: "Delivering Normally",
				nextEligibleDelivery: "Next Eligible Delivery",
				noUpcomingScheduled: "No upcoming scheduled date",
				shiftsPrefix: "Shifts: {{shifts}}",
				activeUpcomingTitle: "Active & Upcoming Exceptions",
				activeSummary: "{{total}} total · {{vacations}} upcoming vacation(s)"
			},
			recordsTitle: "Exception & Temporary Change Records",
			filterTypeAria: "Filter by exception type",
			allTypes: "All Types",
			typeOptions: {
				VACATION: "Vacations",
				SKIP_DELIVERY: "Skip Delivery",
				QUANTITY_OVERRIDE: "Quantity Overrides",
				EXTRA_REQUIREMENT: "Planned Extras"
			},
			filterStatusAria: "Filter by exception status",
			allStatuses: "All Statuses",
			scheduledActive: "Scheduled / Active",
			cancelled: "Cancelled",
			loading: "Loading customer exceptions",
			loadError: "Unable to load customer exceptions.",
			emptyTitle: "No customer delivery exceptions found",
			emptyDescription: "Schedule a vacation, single-day skip, temporary quantity change, or planned extra milk above.",
			card: {
				subscriptionLine: "Subscription: {{code}} ({{shift}})",
				productLine: "Product: {{name}} ({{code}})",
				tempQuantity: "Temporary Quantity:",
				extraQuantity: "Extra Quantity:",
				weekdaysPrefix: " · Weekdays: {{days}}",
				reasonPrefix: "Reason:",
				noteSuffix: " · Note: {{note}}",
				nextResumption: "Expected next regular resumption: {{date}}",
				cancelledMeta: "Cancelled: {{reason}} ({{date}})"
			},
			actions: {
				auditHistory: "Audit History",
				edit: "Edit",
				endEarly: "End Early",
				cancel: "Cancel"
			},
			modal: {
				editTitle: "Edit {{type}}",
				scheduleTitle: "Schedule {{type}}",
				exceptionTypeLabel: "Exception Type",
				typeSelectOptions: {
					VACATION: "Customer Vacation (Pause Deliveries)",
					SKIP_DELIVERY: "Skip Delivery",
					QUANTITY_OVERRIDE: "Temporary Quantity Change",
					EXTRA_REQUIREMENT: "Extra Milk / Planned Extra"
				},
				targetSubLabel: "Target Recurring Subscription",
				productLabel: "Product",
				schedulePatternLabel: "Extra Schedule Pattern",
				patternOptions: {
					SINGLE_DATE: "Single Date",
					DATE_RANGE: "Date Range (Every Day in Range)",
					SELECTED_WEEKDAYS: "Selected Weekdays in Range"
				},
				selectWeekdaysLabel: "Select Weekdays",
				deliveryDateLabel: "Delivery Date",
				startDateLabel: "Start Date",
				endDateLabel: "End Date (Inclusive)",
				applicableShiftLabel: "Applicable Shift",
				shiftOptions: {
					ALL_SHIFTS: "All Shifts (Morning & Evening)",
					MORNING: "Morning Shift Only",
					EVENING: "Evening Shift Only"
				},
				tempQtyLabel: "Temporary Quantity",
				extraQtyLabel: "Extra Quantity",
				unitLabel: "Unit",
				reasonLabel: "Reason (Required for Audit Trail)",
				reasonPlaceholder: "e.g. Family out of station for wedding",
				notesLabel: "Notes (Optional)",
				notesPlaceholder: "Additional delivery notes...",
				calculating: "Calculating...",
				refreshPreview: "Refresh Preview",
				previewImpact: "Preview Impact",
				saving: "Saving...",
				confirmUpdate: "Confirm & Update",
				confirmSave: "Confirm & Save"
			},
			preview: {
				confirmedTitle: "Impact Preview Confirmed",
				affectedDays: "Affected Days: {{count}}",
				scheduledOccurrences: "Scheduled Occurrences: {{count}}",
				alreadySuppressed: "Already Suppressed: {{count}}",
				estChargeDelta: "Est. Charge Delta: {{amount}}",
				pendingToday: "Pending Sheet Items Today: {{count}}",
				protectedCompleted: "Protected Completed Items: {{count}}",
				nextEligible: "Next eligible delivery: {{date}} ({{shifts}})",
				overlappingTitle: "Overlapping Exceptions Detected"
			},
			endEarlyModal: {
				title: "End {{type}} Early",
				description: "Adjust the final inclusive date so normal deliveries resume immediately after.",
				newFinalDateLabel: "New Final Date (Inclusive)",
				reasonLabel: "Reason",
				confirm: "Confirm End Early",
				defaultReasonStart: "Customer resumed early",
				defaultReasonTrigger: "Customer returned early",
				error: "Unable to end exception early."
			},
			cancelModal: {
				title: "Cancel {{type}}",
				description: "Cancelling removes this scheduled exception and reconciles today's uncompleted sheet items safely. Already delivered items remain untouched.",
				reasonLabel: "Cancellation Reason (Optional)",
				reasonPlaceholder: "e.g. Trip postponed",
				restorePendingLabel: "Restore today's auto-cancelled pending deliveries if sheet exists",
				keepException: "Keep Exception",
				cancelling: "Cancelling...",
				confirmCancel: "Confirm Cancel",
				error: "Unable to cancel exception."
			},
			auditModal: {
				title: "Exception Audit Trail",
				loading: "Loading audit events",
				empty: "No audit events recorded."
			},
			banners: {
				updated: "Delivery exception updated and today's sheet reconciled.",
				saved: "{{type}} saved and reconciled.",
				endedEarly: "Exception ended early and delivery schedule updated.",
				cancelled: "Exception cancelled and eligible pending items reconciled."
			},
			errors: {
				validQuantity: "Please enter a valid quantity.",
				selectSubscription: "Select a recurring customer subscription to override.",
				selectProduct: "Select a product for the planned extra.",
				selectWeekday: "Select at least one weekday for recurring extra milk.",
				provideReason: "Please provide a clear operational reason.",
				previewError: "Unable to preview exception impact.",
				saveError: "Unable to save exception."
			},
			defaultReasons: {
				VACATION: "Out of town",
				SKIP_DELIVERY: "Customer requested skip",
				QUANTITY_OVERRIDE: "Temporary quantity change",
				EXTRA_REQUIREMENT: "Extra milk needed"
			},
			units: {
				litre: "Litres (L)",
				ml: "Millilitres (ml)",
				kg: "Kilograms (kg)",
				gram: "Grams (g)",
				piece: "Pieces",
				packet: "Packets"
			}
		},
		calendarPanel: {
			title: "Read-Only Monthly Expected Delivery Calendar & Estimate",
			subtitle: "Preview expected scheduled deliveries across 28/29/30/31 calendar days. Excludes opening balances, dues, payments, and actual deliveries.",
			monthAria: "Select calendar month",
			productAria: "Filter calendar by product",
			allProducts: "All Products",
			shiftAria: "Filter calendar by shift",
			allShifts: "All Shifts",
			loading: "Generating monthly schedule preview",
			loadError: "Unable to load monthly calendar.",
			recurringEstimateNote: "Recurring estimate only (excl. balances & invoices)",
			scheduledDeliveries: "Scheduled Deliveries",
			calendarDays: "Calendar days in month: {{count}}",
			missingRateOccurrences: "Missing Rate Occurrences",
			excludeUnpriced: "Estimate excludes unpriced dates",
			allPriced: "All scheduled dates priced",
			adjustmentsTitle: "Monthly Quantity Adjustments Breakdown",
			breakdown: {
				recurring: "Recurring:",
				vacation: "− Vacation:",
				skips: "− Skips:",
				holidays: "− Holidays:",
				plusOverride: "+ Override:",
				minusOverride: "− Override:",
				plannedExtra: "+ Planned Extra:",
				finalExpected: "= Final Expected:"
			},
			totalsTable: {
				product: "Product",
				deliveries: "Deliveries",
				unpricedCount: " ({{count}} unpriced)",
				expectedQty: "Expected Quantity",
				estimatedCharges: "Estimated Charges"
			},
			showingDays: "Showing {{visible}} of {{total}} calendar days",
			showActiveOnly: "Show only active schedule dates",
			showAllDays: "Show all calendar days",
			emptyMonth: "No scheduled deliveries or revisions found for {{month}}.",
			table: {
				date: "Date",
				product: "Product",
				shift: "Shift",
				expectedQty: "Expected Qty",
				rate: "Rate",
				status: "Status",
				estimatedAmount: "Estimated Amount",
				noLines: "No subscription lines on this date",
				noLinesMobile: "No subscription lines",
				plannedExtraTag: "(Planned Extra)",
				plannedExtraMobile: " · Planned Extra",
				regularPrefix: "Regular"
			},
			eligibility: {
				QTY_OVERRIDE: "Qty Override",
				SCHEDULED: "Scheduled",
				VACATION_SKIPPED: "Vacation",
				DELIVERY_SKIPPED: "Skipped",
				SHOP_HOLIDAY: "Shop Holiday",
				PLANNED_EXTRA: "Planned Extra",
				SUBSCRIPTION_PAUSED: "Sub Paused",
				SUBSCRIPTION_STOPPED: "Sub Stopped",
				CUSTOMER_INACTIVE: "Customer Inactive",
				PRODUCT_UNAVAILABLE: "Product Inactive",
				RATE_UNAVAILABLE: "Rate Missing",
				NOT_SCHEDULED: "Not Scheduled"
			}
		},
		deliveryHistory: {
			title: "Actual Delivery Log & Calendar-Month Summary",
			subtitle: "Recorded deliveries and actual delivered charges for {{name}}{{suffix}}.",
			inactiveSuffix: " (Historical / Inactive)",
			monthAria: "Select delivery month",
			shiftAria: "Filter by shift",
			allShifts: "All Shifts",
			statusAria: "Filter by delivery status",
			allStatuses: "All Statuses",
			loading: "Loading customer delivery history",
			loadError: "Unable to load customer delivery history.",
			kpi: {
				deliveredCalendarDays: "Delivered Calendar Days",
				daysUnit: " / {{count}}d",
				scheduledDaysInMonth: "{{count}} scheduled days in {{month}}",
				deliveredShiftVisits: "Delivered Shift Visits",
				itemsDelivered: "{{count}} items delivered",
				exceptionsPending: "Exceptions & Pending",
				exceptionsSummary: "{{missed}} missed · {{cancelled}} cancelled · {{pending}} pending",
				actualDeliveredCharges: "Actual Delivered Charges",
				recordedOnly: "Recorded deliveries only"
			},
			productTotalsTitle: "Delivered Quantity & Charges by Product ({{month}})",
			productTable: {
				product: "Product",
				deliveredQty: "Delivered Qty",
				lines: "Lines",
				actualCharge: "Actual Charge"
			},
			logTitle: "Itemized Delivery Log ({{count}})",
			emptyTitle: "No delivery records for this filter",
			emptyDescription: "Generate daily deliveries from the Deliveries workspace or switch month/status filters.",
			logTable: {
				dateShift: "Date & Shift",
				product: "Product",
				scheduled: "Scheduled",
				delivered: "Delivered",
				status: "Status",
				actualCharge: "Actual Charge",
				extraOrder: "Extra Order",
				subscription: "Subscription",
				rateUnavailable: "Rate Unavailable"
			},
			auditTitle: "Delivery & Correction Audit Events ({{count}})",
			byActor: "by {{name}} ({{role}})"
		}
	},
	modules: {
		names: {
			DELIVERY: "Home Delivery",
			PICKUP: "Store Pickup",
			POS: "Walk-in POS"
		},
		statuses: {
			ACTIVE: "Active",
			UPCOMING: "Upcoming",
			EXPIRED: "Expired",
			REVOKED: "Revoked",
			NOT_ENTITLED: "Not Entitled"
		},
		sources: {
			PLAN_INCLUDED: "Plan Included",
			PLATFORM_GRANTED: "Platform Granted",
			COMPLIMENTARY: "Complimentary",
			LEGACY_DEFAULT: "Legacy Default"
		}
	}
};
// \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function(dep) {
	return "/" + dep;
};
var seen = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
	if (href in seen) return seen[href];
	const promise = preload();
	if (!promise) {
		seen[href] = void 0;
		return;
	}
	const preloadPromise = promise.then(() => {
		seen[href] = void 0;
	}, (err) => {
		seen[href] = void 0;
		throw err;
	});
	seen[href] = preloadPromise;
	return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(
				specifier,
				/** #__KEEP__ */
				import.meta.url
			);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			const isCss = isCssPreloadUrl(dep);
			return preloadOnce(seen, dep.href, () => {
				if (preloadedHrefs === void 0) {
					preloadedHrefs = {
						all: /* @__PURE__ */ new Set(),
						styles: /* @__PURE__ */ new Set()
					};
					const links = document.getElementsByTagName("link");
					for (let i = links.length - 1; i >= 0; i--) {
						const link = links[i];
						preloadedHrefs.all.add(link.href);
						if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
					}
				}
				if ((isCss ? preloadedHrefs.styles : preloadedHrefs.all).has(dep.href)) return;
				const link = document.createElement("link");
				link.rel = isCss ? "stylesheet" : scriptRel;
				if (!isCss) link.as = "script";
				link.crossOrigin = "";
				link.href = dep.href;
				if (cspNonce) link.setAttribute("nonce", cspNonce);
				document.head.appendChild(link);
				if (isCss) return new Promise((res, rej) => {
					const handleSettle = (e) => {
						link.removeEventListener("load", handleSettle);
						link.removeEventListener("error", handleSettle);
						if (e.type === "error") rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`));
						else res(e);
					};
					link.addEventListener("load", handleSettle);
					link.addEventListener("error", handleSettle);
				});
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
// src/i18n/index.ts
var EN_RESOURCES = {
	common: commonEn,
	auth: authEn,
	nav: navEn,
	pwa: pwaEn,
	admin: adminEn,
	employee: employeeEn,
	shop: shopEn,
	finance: financeEn
};
var explicitGuestChoiceLocale = null;
function normalizeLocale(raw) {
	if (!raw) return DEFAULT_LOCALE;
	const trimmed = raw.trim();
	if (SUPPORTED_LOCALES.includes(trimmed)) return trimmed;
	const lower = trimmed.toLowerCase();
	if (lower === "hi" || lower.startsWith("hi-")) return "hi-IN";
	if (lower === "te" || lower.startsWith("te-")) return "te-IN";
	return DEFAULT_LOCALE;
}
function getSavedLocalLocale() {
	if (typeof window === "undefined") return DEFAULT_LOCALE;
	try {
		return normalizeLocale(window.localStorage.getItem(LOCALE_STORAGE_KEY));
	} catch {
		return DEFAULT_LOCALE;
	}
}
function saveLocalLocale(locale) {
	if (typeof window === "undefined") return;
	try {
		window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
	} catch {}
}
function applyHtmlLang(locale) {
	if (typeof document !== "undefined" && document.documentElement) document.documentElement.lang = locale;
}
async function loadDynamicLocaleNamespace(language, namespace) {
	const normalizedLang = normalizeLocale(language);
	const ns = namespace;
	if (normalizedLang === "en-IN") return EN_RESOURCES[ns] ?? {};
	switch (`${normalizedLang}:${ns}`) {
		case "hi-IN:common": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./common-Bku9n274.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "hi-IN:auth": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./auth-Bw798Xfs.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "hi-IN:nav": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./nav-CC6-gveY.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "hi-IN:pwa": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./pwa-73m0oj4x.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "hi-IN:admin": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./admin-CcjtGijp.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "hi-IN:employee": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./employee-DM1MwKv8.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "hi-IN:shop": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./shop-CDPAgND_.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "hi-IN:finance": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./finance-f9FNVQOB.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "te-IN:common": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./common-DcNG1JGI.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "te-IN:auth": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./auth-ntlScfsp.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "te-IN:nav": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./nav-BnieIc7c.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "te-IN:pwa": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./pwa-CeTdTHsX.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "te-IN:admin": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./admin-BPckD8vC.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "te-IN:employee": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./employee-BQQIu8Ve.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "te-IN:shop": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./shop-DAcjnVmK.js");
			return { default: __vite_default__ };
		}, [])).default;
		case "te-IN:finance": return (await __vitePreload(async () => {
			const { default: __vite_default__ } = await import("./finance-Bff44sv8.js");
			return { default: __vite_default__ };
		}, [])).default;
		default: return EN_RESOURCES[ns] ?? {};
	}
}
var lazyLocaleBackend = {
	type: "backend",
	init: () => void 0,
	read: (language, namespace, callback) => {
		loadDynamicLocaleNamespace(language, namespace).then((bundle) => callback(null, bundle)).catch((error) => callback(error, false));
	}
};
var i18n = instance.createInstance();
var initialLocale = getSavedLocalLocale();
applyHtmlLang(initialLocale);
i18n.use(lazyLocaleBackend).use(initReactI18next).init({
	lng: initialLocale,
	fallbackLng: DEFAULT_LOCALE,
	supportedLngs: [...SUPPORTED_LOCALES],
	partialBundledLanguages: true,
	ns: [...I18N_NAMESPACES],
	defaultNS: "common",
	fallbackNS: "common",
	resources: { "en-IN": EN_RESOURCES },
	interpolation: { escapeValue: false },
	react: { useSuspense: false }
});
function getCurrentLocale() {
	return normalizeLocale(i18n.resolvedLanguage || i18n.language || getSavedLocalLocale());
}
async function ensureLocaleLoaded(locale, namespaces = I18N_NAMESPACES) {
	if (locale === "en-IN") return;
	await Promise.all(namespaces.map(async (ns) => {
		if (!i18n.hasResourceBundle(locale, ns)) {
			const bundle = await loadDynamicLocaleNamespace(locale, ns);
			i18n.addResourceBundle(locale, ns, bundle, true, true);
		}
	}));
}
async function changeAppLanguage(locale, options) {
	const normalized = normalizeLocale(locale);
	saveLocalLocale(normalized);
	applyHtmlLang(normalized);
	if (options?.explicitGuestChoice) explicitGuestChoiceLocale = normalized;
	await ensureLocaleLoaded(normalized, I18N_NAMESPACES);
	await i18n.changeLanguage(normalized);
	return normalized;
}
function consumeExplicitGuestLocaleChoice() {
	const chosen = explicitGuestChoiceLocale;
	explicitGuestChoiceLocale = null;
	return chosen;
}
function clearExplicitGuestLocaleChoice() {
	explicitGuestChoiceLocale = null;
}
// node_modules/@tanstack/query-core/build/modern/mutationCache.js
/**
* The `MutationCache` is the storage for mutations.
*
* Normally, you will not interact with the `MutationCache` directly and instead use a
* `QueryClient`. You can subscribe to it (inherited from `Subscribable`) to be informed of
* safe/known updates to the cache, such as mutations being added, removed, or updated.
* @example
* ```ts
* const unsubscribe = mutationCache.subscribe((event) => {
*   console.log(event.type, event.mutation)
* })
* ```
*/
var MutationCache = class extends Subscribable {
	#mutations;
	#scopes;
	#mutationId;
	constructor(config = {}) {
		super();
		this.config = config;
		this.#mutations = /* @__PURE__ */ new Set();
		this.#scopes = /* @__PURE__ */ new Map();
		this.#mutationId = 0;
	}
	/**
	* Creates a mutation and adds it to the cache.
	* @internal
	* @param client - The client the mutation belongs to, used to default its options.
	* @param options - The mutation options. They are defaulted with {@link
	* QueryClient#defaultMutationOptions}.
	* @param state - The initial state of the mutation, e.g. when restoring a dehydrated mutation.
	* @returns The new mutation, already added to the cache.
	*/
	build(client, options, state) {
		const mutation = new Mutation({
			client,
			mutationCache: this,
			mutationId: ++this.#mutationId,
			options: client.defaultMutationOptions(options),
			state
		});
		this.add(mutation);
		return mutation;
	}
	/**
	* Adds a mutation to the cache.
	* @internal
	* @param mutation - The mutation to add. If it has a `scope`, it is queued in that scope.
	*/
	add(mutation) {
		this.#mutations.add(mutation);
		const scope = scopeFor(mutation);
		if (typeof scope === "string") {
			const scopedMutations = this.#scopes.get(scope);
			if (scopedMutations) scopedMutations.push(mutation);
			else this.#scopes.set(scope, [mutation]);
		}
		this.notify({
			type: "added",
			mutation
		});
	}
	/**
	* Removes a mutation from the cache and clears its garbage collection timer.
	* @internal
	* @param mutation - The mutation to remove, also from its scope's queue.
	*/
	remove(mutation) {
		if (this.#mutations.delete(mutation)) {
			mutation.destroy();
			const scope = scopeFor(mutation);
			if (typeof scope === "string") {
				const scopedMutations = this.#scopes.get(scope);
				if (scopedMutations) {
					if (scopedMutations.length > 1) {
						const index = scopedMutations.indexOf(mutation);
						if (index !== -1) scopedMutations.splice(index, 1);
					} else if (scopedMutations[0] === mutation) this.#scopes.delete(scope);
				}
			}
		}
		this.notify({
			type: "removed",
			mutation
		});
	}
	/**
	* Checks whether this cache still holds the given mutation.
	* @internal
	* @param mutation - The mutation to check.
	* @returns Whether the mutation is in the cache.
	*/
	has(mutation) {
		return this.#mutations.has(mutation);
	}
	/**
	* Checks whether a mutation can run now, given the other mutations in its `scope`.
	* @internal
	* @param mutation - The mutation to check.
	* @returns `true` if the mutation has no `scope`, or no other mutation in its scope is pending
	* ahead of it.
	*/
	canRun(mutation) {
		const scope = scopeFor(mutation);
		if (typeof scope === "string") {
			const firstPendingMutation = this.#scopes.get(scope)?.find((m) => m.state.status === "pending");
			return !firstPendingMutation || firstPendingMutation === mutation;
		} else return true;
	}
	/**
	* Continues the next paused mutation in the same `scope` after a mutation finishes.
	* @internal
	* @param mutation - The mutation that finished.
	* @returns A promise that resolves once the next paused mutation in the same scope has continued,
	* or immediately if there is none.
	*/
	runNext(mutation) {
		const scope = scopeFor(mutation);
		if (typeof scope === "string") return (this.#scopes.get(scope)?.find((m) => m !== mutation && m.state.isPaused))?.continue() ?? Promise.resolve();
		else return Promise.resolve();
	}
	/**
	* Removes all mutations and clears their garbage collection timers.
	* Mutations that are already running continue to execute.
	* @example
	* ```ts
	* const mutationCache = queryClient.getMutationCache()
	*
	* mutationCache.clear()
	* ```
	*/
	clear() {
		notifyManager.batch(() => {
			const mutations = this.getAll();
			this.#mutations.clear();
			this.#scopes.clear();
			mutations.forEach((mutation) => mutation.destroy());
			mutations.forEach((mutation) => {
				this.notify({
					type: "removed",
					mutation
				});
			});
		});
	}
	/**
	* Returns all mutations within the cache.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about a mutation in rare scenarios.
	* @returns Every mutation in the cache.
	* @example
	* ```ts
	* const mutationCache = queryClient.getMutationCache()
	*
	* const mutations = mutationCache.getAll()
	* ```
	*/
	getAll() {
		return Array.from(this.#mutations);
	}
	/**
	* A slightly more advanced method that can be used to get an existing mutation instance from
	* the cache. If the mutation does not exist, `undefined` is returned.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about a mutation in rare scenarios.
	* @param filters - The filters to match. `exact` defaults to `true`.
	* @returns The first matching mutation, or `undefined`.
	* @see {@link MutationCache#findAll}
	* @example
	* ```ts
	* const mutationCache = queryClient.getMutationCache()
	*
	* const mutation = mutationCache.find({ mutationKey: ['addPost'] })
	* ```
	*/
	find(filters) {
		const defaultedFilters = {
			exact: true,
			...filters
		};
		return this.getAll().find((mutation) => matchMutation(defaultedFilters, mutation));
	}
	/**
	* An even more advanced method that can be used to get existing mutation instances from the
	* cache that match the given filters. If no mutations match, an empty array is returned.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about mutations in rare scenarios.
	* @param filters - The filters to match. Without filters, every mutation is returned.
	* @returns The matching mutations.
	* @see {@link MutationCache#find}
	* @example
	* ```ts
	* const mutationCache = queryClient.getMutationCache()
	*
	* const mutations = mutationCache.findAll({ mutationKey: ['addPost'] })
	* ```
	*/
	findAll(filters = {}) {
		return this.getAll().filter((mutation) => matchMutation(filters, mutation));
	}
	/**
	* Notifies every cache listener of an event, in one batch.
	* @internal
	* @param event - The event passed to every listener.
	*/
	notify(event) {
		notifyManager.batch(() => {
			this.listeners.forEach((listener) => {
				listener(event);
			});
		});
	}
	/**
	* Continues every paused mutation, e.g. when the app comes back online.
	* @internal
	* @returns A promise that resolves once every paused mutation has continued and settled.
	*/
	resumePausedMutations() {
		const pausedMutations = this.getAll().filter((x) => x.state.isPaused);
		return notifyManager.batch(() => Promise.all(pausedMutations.map((mutation) => mutation.continue().catch(noop$1))));
	}
};
/**
* Returns the scope id of a mutation, used to run mutations with the same scope one after another.
* @param mutation - The mutation to read the scope of.
* @returns The mutation's `scope.id`, or `undefined` if it has no scope.
*/
function scopeFor(mutation) {
	return mutation.options.scope?.id;
}
// node_modules/@tanstack/query-core/build/modern/queryCache.js
/**
* The `QueryCache` is the storage mechanism for TanStack Query. It stores all the data, meta
* information, and state of the queries it contains.
*
* Normally, you will not interact with the `QueryCache` directly and instead use a `QueryClient`
* for a specific cache. You can subscribe to it (inherited from `Subscribable`) to be informed of
* safe/known updates to the cache, such as queries being added, removed, or updated — updates made
* outside of the cache's own tracked mechanisms (e.g. mutating a query's state object directly) do
* not notify subscribers.
* @example
* ```ts
* const unsubscribe = queryCache.subscribe((event) => {
*   console.log(event.type, event.query)
* })
* ```
*/
var QueryCache = class extends Subscribable {
	#queries;
	constructor(config = {}) {
		super();
		this.config = config;
		this.#queries = /* @__PURE__ */ new Map();
	}
	/**
	* Returns the existing `Query` instance for the given options' `queryKey`/`queryHash`, or
	* builds and adds a new one to the cache if none exists yet. Used by framework adapters and
	* plugins (e.g. broadcast/persistence) that need to get-or-create a `Query` directly, bypassing
	* the reactive `QueryObserver` machinery.
	* @param client - The client the query belongs to, used to default its options.
	* @param options - The query options, including the `queryKey`. A new query is created with the
	* options defaulted by {@link QueryClient#defaultQueryOptions}.
	* @param state - The initial state of a newly created query, e.g. when hydrating. Ignored if the
	* query already exists.
	* @returns The existing or newly created query.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* const query = queryCache.build(queryClient, {
	*   queryKey: ['posts'],
	*   queryFn: fetchPosts,
	* })
	* ```
	*/
	build(client, options, state) {
		const queryKey = options.queryKey;
		const queryHash = options.queryHash ?? hashQueryKeyByOptions(queryKey, options);
		let query = this.get(queryHash);
		if (!query) {
			query = new Query({
				client,
				queryKey,
				queryHash,
				options: client.defaultQueryOptions(options),
				state,
				defaultOptions: client.getQueryDefaults(queryKey)
			});
			this.add(query);
		}
		return query;
	}
	/**
	* Adds a query to the cache.
	* @internal
	* @param query - The query to add. If a query with the same hash is already cached, nothing
	* happens.
	*/
	add(query) {
		if (!this.#queries.has(query.queryHash)) {
			this.#queries.set(query.queryHash, query);
			this.notify({
				type: "added",
				query
			});
		}
	}
	/**
	* Destroys the given `Query` and removes it from the cache, notifying subscribers with a
	* `'removed'` event. A no-op if the query is no longer the one currently stored under its hash
	* (e.g. it was already replaced). Used by plugins (e.g. the broadcast client) that mirror
	* removals across `QueryCache` instances.
	* @param query - The query to remove.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	* const query = queryCache.find({ queryKey: ['posts'] })
	*
	* if (query) {
	*   queryCache.remove(query)
	* }
	* ```
	*/
	remove(query) {
		if (this.#queries.get(query.queryHash) === query) {
			query.destroy();
			this.#queries.delete(query.queryHash);
			this.notify({
				type: "removed",
				query
			});
		}
	}
	/**
	* Removes all queries from the cache.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* queryCache.clear()
	* ```
	*/
	clear() {
		notifyManager.batch(() => {
			this.getAll().forEach((query) => {
				this.remove(query);
			});
		});
	}
	/**
	* Returns the `Query` instance stored under the given `queryHash`, or `undefined` if none
	* exists. Unlike {@link QueryCache#find}, this looks up by the already-computed hash rather
	* than by `QueryFilters`. Used by plugins (e.g. broadcast/hydration) that already have a hash
	* to look up directly.
	* @param queryHash - The hash of the query to look up.
	* @returns The query stored under the hash, or `undefined`.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	* const queryHash = hashKey(['posts'])
	*
	* const query = queryCache.get(queryHash)
	* ```
	*/
	get(queryHash) {
		return this.#queries.get(queryHash);
	}
	/**
	* Returns all queries within the cache.
	* @returns Every query in the cache.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* const queries = queryCache.getAll()
	* ```
	*/
	getAll() {
		return [...this.#queries.values()];
	}
	/**
	* A slightly more advanced method that can be used to get an existing query instance from the
	* cache. This instance not only contains all the state for the query, but all of the instances,
	* and underlying guts of the query as well. If the query does not exist, `undefined` is
	* returned.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about a query in rare scenarios (e.g. looking at `query.state.dataUpdatedAt` to
	* decide whether a query is fresh enough to be used as an initial value).
	* @param filters - The filters to match, including the required `queryKey`. `exact` defaults to
	* `true`.
	* @returns The first matching query, or `undefined`.
	* @see {@link QueryCache#findAll}
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* const query = queryCache.find({ queryKey: ['posts'] })
	* ```
	*/
	find(filters) {
		const defaultedFilters = {
			exact: true,
			...filters
		};
		return this.getAll().find((query) => matchQuery(defaultedFilters, query));
	}
	/**
	* An even more advanced method that can be used to get existing query instances from the cache
	* that partially match a query key. If no queries match, an empty array is returned.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about queries in rare scenarios.
	* @param filters - The filters to match. Without filters, every query is returned.
	* @returns The matching queries.
	* @see {@link QueryCache#find}
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* const queries = queryCache.findAll({ queryKey: ['posts'] })
	* ```
	*/
	findAll(filters = {}) {
		const queries = this.getAll();
		return Object.keys(filters).length > 0 ? queries.filter((query) => matchQuery(filters, query)) : queries;
	}
	/**
	* Notifies every cache listener of an event, in one batch.
	* @internal
	* @param event - The event passed to every listener.
	*/
	notify(event) {
		notifyManager.batch(() => {
			this.listeners.forEach((listener) => {
				listener(event);
			});
		});
	}
	/**
	* Calls {@link Query#onFocus} on every cached query, in one batch.
	* @internal
	*/
	onFocus() {
		notifyManager.batch(() => {
			this.getAll().forEach((query) => {
				query.onFocus();
			});
		});
	}
	/**
	* Calls {@link Query#onOnline} on every cached query, in one batch.
	* @internal
	*/
	onOnline() {
		notifyManager.batch(() => {
			this.getAll().forEach((query) => {
				query.onOnline();
			});
		});
	}
};
// node_modules/@tanstack/query-core/build/modern/queryClient.js
/**
* `QueryClient` is used to interact with a cache of queries and mutations. It owns a
* `QueryCache` and a `MutationCache` (creating default ones if none are passed in) and holds
* the default options that are applied to queries and mutations created through it.
* @example
* ```ts
* const queryClient = new QueryClient({
*   defaultOptions: {
*     queries: {
*       staleTime: Infinity,
*     },
*   },
* })
*
* await queryClient.query({ queryKey: ['posts'], queryFn: fetchPosts })
* ```
*/
var QueryClient = class {
	#queryCache;
	#mutationCache;
	#defaultOptions;
	#queryDefaults;
	#mutationDefaults;
	#mountCount;
	#unsubscribeFocus;
	#unsubscribeOnline;
	constructor(config = {}) {
		this.#queryCache = config.queryCache || new QueryCache();
		this.#mutationCache = config.mutationCache || new MutationCache();
		this.#defaultOptions = config.defaultOptions || {};
		this.#queryDefaults = /* @__PURE__ */ new Map();
		this.#mutationDefaults = /* @__PURE__ */ new Map();
		this.#mountCount = 0;
	}
	/**
	* Called by a framework adapter's `QueryClientProvider`-equivalent when it mounts, to start
	* listening for focus/online events and resume paused mutations. Ref-counted via an internal
	* mount count, so nested or multiple providers sharing the same `QueryClient` don't tear down
	* the shared listeners until the last one unmounts.
	*/
	mount() {
		this.#mountCount++;
		if (this.#mountCount !== 1) return;
		this.#unsubscribeFocus = focusManager.subscribe(async (focused) => {
			if (focused) {
				await this.resumePausedMutations();
				this.#queryCache.onFocus();
			}
		});
		this.#unsubscribeOnline = onlineManager.subscribe(async (online) => {
			if (online) {
				await this.resumePausedMutations();
				this.#queryCache.onOnline();
			}
		});
	}
	/**
	* The inverse of {@link QueryClient#mount} — called by a framework adapter's
	* `QueryClientProvider`-equivalent when it unmounts. Only tears down the focus/online
	* listeners once the mount count returns to `0`.
	*/
	unmount() {
		this.#mountCount--;
		if (this.#mountCount !== 0) return;
		this.#unsubscribeFocus?.();
		this.#unsubscribeFocus = void 0;
		this.#unsubscribeOnline?.();
		this.#unsubscribeOnline = void 0;
	}
	/**
	* Returns the number of queries in the cache that are currently fetching, optionally
	* matching a set of filters. This includes background-fetching, loading new pages, and
	* loading more infinite query results.
	* @param filters - Narrows down which fetching queries are counted. Without filters, every
	* fetching query is counted.
	* @returns The number of matching queries whose `fetchStatus` is `'fetching'`.
	* @example
	* ```ts
	* if (queryClient.isFetching()) {
	*   console.log('At least one query is fetching!')
	* }
	* ```
	*/
	isFetching(filters) {
		return this.#queryCache.findAll({
			...filters,
			fetchStatus: "fetching"
		}).length;
	}
	/**
	* Returns the number of mutations in the cache that are currently pending, optionally
	* matching a set of filters.
	* @param filters - Narrows down which pending mutations are counted. Without filters, every
	* pending mutation is counted.
	* @returns The number of matching mutations whose `status` is `'pending'`.
	* @example
	* ```ts
	* if (queryClient.isMutating()) {
	*   console.log('At least one mutation is pending!')
	* }
	* ```
	*/
	isMutating(filters) {
		return this.#mutationCache.findAll({
			...filters,
			status: "pending"
		}).length;
	}
	/**
	* Imperative (non-reactive) way to retrieve data for a QueryKey.
	* Should only be used in callbacks or functions where reading the latest data is necessary, e.g. for optimistic updates.
	*
	* Hint: Do not use this function inside a component, because it won't receive updates.
	* Use `useQuery` to create a `QueryObserver` that subscribes to changes.
	* @param queryKey - The query key of the query to read.
	* @returns The cached data for the query, or `undefined` if no query with this key has been observed yet.
	* @see {@link QueryClient#getQueriesData}
	*/
	getQueryData(queryKey) {
		const options = this.defaultQueryOptions({ queryKey });
		return this.#queryCache.get(options.queryHash)?.state.data;
	}
	/**
	* Returns the cached data of a query, or fetches it if there is none. With `revalidateIfStale`,
	* stale cached data is also refetched in the background.
	* @param options - The query options. If the query has no cached data yet, it is fetched with
	* these options.
	* @returns A promise that resolves to the cached data, or to the fetched data if nothing was
	* cached yet.
	* @deprecated Use queryClient.query({ ...options, staleTime: 'static' }) instead. This method will be removed in the next major version.
	*/
	ensureQueryData(options) {
		const defaultedOptions = this.defaultQueryOptions(options);
		const query = this.#queryCache.build(this, defaultedOptions);
		const cachedData = query.state.data;
		if (cachedData === void 0) return this.fetchQuery(options);
		if (options.revalidateIfStale && query.isStaleByTime(resolveQueryValue(defaultedOptions.staleTime, query))) this.prefetchQuery(defaultedOptions);
		return Promise.resolve(cachedData);
	}
	/**
	* Imperative (non-reactive) way to retrieve the cached data of multiple queries at once.
	* Only queries matching the given filters are returned; if none match, an empty array is
	* returned.
	*
	* Because the matched queries can hold data of different shapes (e.g. a broad filter can match
	* queries with unrelated data types), the `TQueryFnData` generic defaults to `unknown` rather
	* than being inferred. Passing a more specific type is a convenience for call sites that know
	* every matched query holds the same shape — it is not checked against the actual cache
	* contents.
	* @param filters - The filters that select which queries to read.
	* @returns An array of query key and data pairs. The data is `undefined` for a query with no cached data.
	* @see {@link QueryClient#getQueryData}
	* @example
	* ```ts
	* const data = queryClient.getQueriesData({ queryKey: ['posts'] })
	* ```
	*/
	getQueriesData(filters) {
		return this.#queryCache.findAll(filters).map(({ queryKey, state }) => {
			return [queryKey, state.data];
		});
	}
	/**
	* Synchronous way to immediately update a query's cached data. If the updater (or the value
	* passed) resolves to `undefined`, the cache is left untouched and no query is created;
	* otherwise, if the query does not exist yet, it will be created. To update multiple queries
	* at once by partially matching query keys, use {@link QueryClient#setQueriesData} instead.
	*
	* Updates must be performed immutably: do not mutate `oldData`, or data previously retrieved
	* via {@link QueryClient#getQueryData}, in place.
	* @param queryKey - The query key to set data for.
	* @param updater - Either the new data, or a function that receives the current data (which
	* may be `undefined`) and returns the new data.
	* @param options - Set `updatedAt` to override the timestamp the written data is recorded with.
	* @returns The data that was written, or `undefined` if the updater returned `undefined` — in that case
	* the write is skipped and the cache is left unchanged.
	* @example
	* ```ts
	* queryClient.setQueryData(['posts'], newPosts)
	*
	* // Or, using an updater function that receives the current data:
	* queryClient.setQueryData(['posts'], (oldPosts) => [...oldPosts, newPost])
	* ```
	*/
	setQueryData(queryKey, updater, options) {
		const defaultedOptions = this.defaultQueryOptions({ queryKey });
		const prevData = this.#queryCache.get(defaultedOptions.queryHash)?.state.data;
		const data = functionalUpdate(updater, prevData);
		if (data === void 0) return;
		return this.#queryCache.build(this, defaultedOptions).setData(data, {
			...options,
			manual: true
		});
	}
	/**
	* Synchronous way to immediately update the cached data of multiple queries at once, using
	* filters or partial query key matching. Only queries that already exist and match the given
	* filters are updated; no new cache entries are created. Internally this calls
	* {@link QueryClient#setQueryData} for each matching query.
	* @param filters - The filters that select which existing queries to update.
	* @param updater - Either the new data, or a function that receives each matched query's current
	* data (which may be `undefined`) and returns the new data.
	* @param options - Set `updatedAt` to override the timestamp the written data is recorded with.
	* @returns One `[queryKey, data]` tuple per matched query, in the same shape and with the same
	* `undefined` case as {@link QueryClient#setQueryData}.
	* @example
	* ```ts
	* queryClient.setQueriesData({ queryKey: ['posts'] }, (oldPosts) =>
	*   oldPosts ? oldPosts.filter((post) => post.id !== deletedId) : oldPosts,
	* )
	* ```
	*/
	setQueriesData(filters, updater, options) {
		return notifyManager.batch(() => this.#queryCache.findAll(filters).map(({ queryKey }) => [queryKey, this.setQueryData(queryKey, updater, options)]));
	}
	/**
	* Imperative (non-reactive) way to retrieve an existing query's state. If the query does not
	* exist, `undefined` is returned.
	* @param queryKey - The query key of the query to read.
	* @returns The query's state, or `undefined` if no query with this key exists.
	* @example
	* ```ts
	* const state = queryClient.getQueryState(['posts'])
	* console.log(state?.dataUpdatedAt)
	* ```
	*/
	getQueryState(queryKey) {
		const options = this.defaultQueryOptions({ queryKey });
		return this.#queryCache.get(options.queryHash)?.state;
	}
	/**
	* Removes queries from the cache that match the given filters. Unlike
	* {@link QueryClient#invalidateQueries} or {@link QueryClient#refetchQueries}, this removes
	* matching queries from the cache instead of refetching them. Without filters, every query in
	* the cache is removed.
	* @param filters - The filters that select which queries to remove. Without filters, every query
	* is removed.
	* @example
	* ```ts
	* queryClient.removeQueries({ queryKey: ['posts'], exact: true })
	* ```
	*/
	removeQueries(filters) {
		const queryCache = this.#queryCache;
		notifyManager.batch(() => {
			queryCache.findAll(filters).forEach((query) => {
				queryCache.remove(query);
			});
		});
	}
	/**
	* Resets queries matching the given filters back to their initial state (e.g. any
	* `initialData`), notifying subscribers rather than removing them. Active queries among the
	* matched set are then refetched, and the returned promise resolves once that refetch settles.
	* @param filters - The filters that select which queries to reset. Without filters, every query
	* is reset.
	* @param options - Passed to the refetch of the active matched queries, e.g. `cancelRefetch` and
	* `throwOnError`.
	* @returns A promise that resolves once the refetch of the active matched queries settles.
	* @example
	* ```ts
	* await queryClient.resetQueries({ queryKey: ['posts'], exact: true })
	* ```
	*/
	resetQueries(filters, options) {
		const queryCache = this.#queryCache;
		return notifyManager.batch(() => {
			const matched = queryCache.findAll(filters);
			const queriesToRefetch = new Set(matched);
			matched.forEach((query) => {
				query.reset();
			});
			return this.refetchQueries({
				type: "active",
				predicate: (query) => queriesToRefetch.has(query)
			}, options);
		});
	}
	/**
	* Cancels outgoing fetches for queries matching the given filters. Most useful when performing
	* optimistic updates, since any outgoing refetch that resolves afterwards would otherwise
	* overwrite the optimistic update. By default (`revert: true`), a cancelled query's data is
	* reverted to its state before the outgoing fetch started.
	*
	* The returned promise never rejects, even if individual cancellations fail.
	* @param filters - The filters that select which queries to cancel. Without filters, every query
	* is cancelled.
	* @param cancelOptions - Passed to each matched query's cancellation. `revert` defaults to
	* `true`.
	* @returns A promise that resolves once every cancellation has settled.
	* @example
	* ```ts
	* await queryClient.cancelQueries({ queryKey: ['posts'], exact: true })
	* ```
	*/
	cancelQueries(filters, cancelOptions = {}) {
		const defaultedCancelOptions = {
			revert: true,
			...cancelOptions
		};
		const promises = notifyManager.batch(() => this.#queryCache.findAll(filters).map((query) => query.cancel(defaultedCancelOptions)));
		return Promise.all(promises).then(noop$1).catch(noop$1);
	}
	/**
	* Marks queries matching the given filters as invalidated. Unlike
	* {@link QueryClient#removeQueries}, invalidated queries stay in the cache.
	*
	* Unless `filters.refetchType` is `'none'`, matching queries are then refetched via
	* {@link QueryClient#refetchQueries}, using `filters.refetchType` if set, otherwise
	* `filters.type`, otherwise `'active'`.
	* @param filters - The filters that select which queries to invalidate, plus `refetchType` to
	* control which of them to refetch afterwards. Without filters, every query is invalidated.
	* @param options - Passed to {@link QueryClient#refetchQueries}, e.g. `cancelRefetch` and
	* `throwOnError`.
	* @returns A promise that resolves once the refetch settles, or immediately if `refetchType` is
	* `'none'`.
	* @example
	* ```ts
	* await queryClient.invalidateQueries({ queryKey: ['posts'], refetchType: 'active' })
	* ```
	*/
	invalidateQueries(filters, options = {}) {
		return notifyManager.batch(() => {
			this.#queryCache.findAll(filters).forEach((query) => {
				query.invalidate();
			});
			if (filters?.refetchType === "none") return Promise.resolve();
			return this.refetchQueries({
				...filters,
				type: filters?.refetchType ?? filters?.type ?? "active"
			}, options);
		});
	}
	/**
	* Refetches queries matching the given filters, regardless of whether they are stale. Without
	* filters, every query in the cache is refetched. Queries that are disabled, or static (only
	* have observers with a static `staleTime`), are never refetched.
	*
	* By default (`cancelRefetch: true`), a currently running fetch is cancelled before the new
	* one starts. The returned promise does not reject on individual query failures unless
	* `throwOnError` is `true`.
	*
	* Initially paused fetches do not delay the returned promise. Their later errors are handled
	* even when `throwOnError` is `true`.
	* @param filters - The filters that select which queries to refetch. Without filters, every query
	* in the cache is included.
	* @param options - Set `cancelRefetch` to `false` to keep a running fetch instead of cancelling
	* it, and `throwOnError` to `true` to reject when a refetch that was not initially paused fails.
	* @returns A promise that resolves once all matching refetches that were not initially paused
	* have settled.
	* @example
	* ```ts
	* // refetch all active queries partially matching a query key:
	* await queryClient.refetchQueries({ queryKey: ['posts'], type: 'active' })
	* ```
	*/
	refetchQueries(filters, options = {}) {
		const fetchOptions = {
			...options,
			cancelRefetch: options.cancelRefetch ?? true
		};
		const promises = notifyManager.batch(() => this.#queryCache.findAll(filters).filter((query) => !query.isDisabled() && !query.isStatic()).map((query) => {
			let promise = query.fetch(void 0, fetchOptions);
			const isPaused = query.state.fetchStatus === "paused";
			if (!fetchOptions.throwOnError || isPaused) promise = promise.catch(noop$1);
			return isPaused ? Promise.resolve() : promise;
		}));
		return Promise.all(promises).then(noop$1);
	}
	/**
	* Asynchronous method to fetch and cache a query, resolving with the data or throwing with
	* the error.
	*
	* If the query already exists in the cache and its data is not stale (per the given
	* `staleTime`), the cached data is returned without fetching. Otherwise, the query is fetched
	* and the promise resolves once the fetch settles. If a `select` function is provided, it is
	* applied to the data in both cases (cached or freshly fetched) before it is returned.
	*
	* Unlike a reactive observer, retries are disabled by default here (`retry: false`) unless
	* explicitly configured, since there is no component to catch a thrown error and retry through
	* re-render.
	*
	* The accepted options are `QueryObserverOptions` minus the fields that only make sense for a
	* reactive observer — `enabled`, `refetchInterval`, `refetchIntervalInBackground`,
	* `refetchOnWindowFocus`, `refetchOnReconnect`, `refetchOnMount`, `retryOnMount`,
	* `notifyOnChangeProps`, `throwOnError`, `suspense`, and `placeholderData` are not part of this
	* method's options.
	*
	* This method replaces the deprecated `fetchQuery`, and — combined with
	* `{ staleTime: 'static' }` — the deprecated `ensureQueryData`.
	* @param options - The query options, including the `queryKey` and the `queryFn` used if the
	* query needs to fetch.
	* @returns A promise that resolves to the data, or to the result of `select` if provided. It
	* rejects with the error from the fetch or from `select`.
	* @example
	* ```ts
	* try {
	*   const data = await queryClient.query({ queryKey, queryFn, staleTime: 10000 })
	* } catch (error) {
	*   console.log(error)
	* }
	* ```
	*/
	async query(options) {
		const defaultedOptions = this.defaultQueryOptions(options);
		if (defaultedOptions.retry === void 0) defaultedOptions.retry = false;
		const query = this.#queryCache.build(this, defaultedOptions);
		const queryData = query.isStaleByTime(resolveQueryValue(defaultedOptions.staleTime, query)) ? await query.fetch(defaultedOptions) : query.state.data;
		const select = defaultedOptions.select;
		if (select) return select(queryData);
		return queryData;
	}
	/**
	* Fetches and caches a query, or returns its cached data if it isn't stale. Unlike in observers,
	* the fetch isn't retried unless `retry` is set.
	* @param options - The query options, including the `queryKey` and the `queryFn` used if the
	* query needs to fetch.
	* @returns A promise that resolves to the cached or fetched data, or rejects with the fetch
	* error.
	* @deprecated Use queryClient.query(options) instead. This method will be removed in the next major version.
	*/
	fetchQuery(options) {
		const defaultedOptions = this.defaultQueryOptions(options);
		if (defaultedOptions.retry === void 0) defaultedOptions.retry = false;
		const query = this.#queryCache.build(this, defaultedOptions);
		return query.isStaleByTime(resolveQueryValue(defaultedOptions.staleTime, query)) ? query.fetch(defaultedOptions) : Promise.resolve(query.state.data);
	}
	/**
	* Fetches and caches a query like {@link QueryClient#fetchQuery}, but ignores the result and any
	* error.
	* @param options - The query options, including the `queryKey` and the `queryFn` used if the
	* query needs to fetch.
	* @returns A promise that resolves once the fetch settles. It never rejects.
	* @deprecated Use queryClient.query(options) instead. You can swallow errors with `.catch(noop)`. This method will be removed in the next major version.
	*/
	prefetchQuery(options) {
		return this.fetchQuery(options).then(noop$1).catch(noop$1);
	}
	/**
	* Asynchronous method to fetch and cache an infinite query, resolving with an
	* {@link InfiniteData} object or throwing with the error.
	*
	* Requires `initialPageParam` and `getNextPageParam`. Use `pages` to specify how many
	* pages to fetch. If you omit `pages`, the client fetches up to the number of cached
	* pages, or one page if the cache has no pages.
	*
	* This method replaces the deprecated `fetchInfiniteQuery`, and — combined with
	* `{ staleTime: 'static' }` — the deprecated `ensureInfiniteQueryData`.
	* @param options - The query to fetch and the options that control which pages to fetch.
	* @returns A promise that resolves to the {@link InfiniteData}, or to the result of `select` if
	* provided. It rejects with the error from the fetch or from `select`.
	* @example
	* ```ts
	* try {
	*   const data = await queryClient.infiniteQuery({
	*     queryKey,
	*     queryFn,
	*     initialPageParam: 0,
	*     getNextPageParam: (lastPage) => lastPage.nextCursor,
	*   })
	*   console.log(data.pages)
	* } catch (error) {
	*   console.log(error)
	* }
	* ```
	*/
	infiniteQuery(options) {
		options._type = "infinite";
		return this.query(options);
	}
	/**
	* Fetches and caches an infinite query, or returns its cached data if it isn't stale.
	* @param options - The infinite query options, including `initialPageParam` and `getNextPageParam`.
	* @returns A promise that resolves to the cached or fetched {@link InfiniteData}, or rejects with
	* the fetch error.
	* @deprecated Use queryClient.infiniteQuery(options) instead. This method will be removed in the next major version.
	*/
	fetchInfiniteQuery(options) {
		options._type = "infinite";
		return this.fetchQuery(options);
	}
	/**
	* Fetches and caches an infinite query like {@link QueryClient#fetchInfiniteQuery}, but ignores
	* the result and any error.
	* @param options - The infinite query options, including `initialPageParam` and `getNextPageParam`.
	* @returns A promise that resolves once the fetch settles. It never rejects.
	* @deprecated Use queryClient.infiniteQuery(options) instead. You can swallow errors with `.catch(noop)`. This method will be removed in the next major version.
	*/
	prefetchInfiniteQuery(options) {
		return this.fetchInfiniteQuery(options).then(noop$1).catch(noop$1);
	}
	/**
	* Returns the cached data of an infinite query, or fetches it if there is none. With
	* `revalidateIfStale`, stale cached data is also refetched in the background.
	* @param options - The infinite query options, including `initialPageParam` and `getNextPageParam`.
	* @returns A promise that resolves to the cached {@link InfiniteData}, or to the fetched data if
	* nothing was cached yet.
	* @deprecated Use queryClient.infiniteQuery({ ...options, staleTime: 'static' }) instead. This method will be removed in the next major version.
	*/
	ensureInfiniteQueryData(options) {
		options._type = "infinite";
		return this.ensureQueryData(options);
	}
	/**
	* Resumes mutations that were paused because there was no network connection. Does nothing
	* (resolving immediately) if the client is currently offline.
	* @returns A promise that resolves once the resumed mutations have settled.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* await queryClient.resumePausedMutations()
	* ```
	*/
	resumePausedMutations() {
		if (onlineManager.isOnline()) return this.#mutationCache.resumePausedMutations();
		return Promise.resolve();
	}
	/**
	* Returns the query cache this client is connected to.
	* @returns The {@link QueryCache} instance.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* const queryCache = queryClient.getQueryCache()
	* const queries = queryCache.findAll({ queryKey: ['posts'] })
	* ```
	*/
	getQueryCache() {
		return this.#queryCache;
	}
	/**
	* Returns the mutation cache this client is connected to.
	* @returns The {@link MutationCache} instance.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* const mutationCache = queryClient.getMutationCache()
	* const mutations = mutationCache.findAll({ status: 'pending' })
	* ```
	*/
	getMutationCache() {
		return this.#mutationCache;
	}
	/**
	* Returns the default options that were set when creating the client, or via
	* {@link QueryClient#setDefaultOptions}.
	* @returns The client's current default options.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* const defaultOptions = queryClient.getDefaultOptions()
	* ```
	*/
	getDefaultOptions() {
		return this.#defaultOptions;
	}
	/**
	* Dynamically sets the default options for this client, overwriting any previously defined
	* default options.
	* @param options - The new default options for queries and mutations.
	* @see {@link QueryClient#getDefaultOptions}
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* queryClient.setDefaultOptions({
	*   queries: {
	*     staleTime: Infinity,
	*   },
	* })
	* ```
	*/
	setDefaultOptions(options) {
		this.#defaultOptions = options;
	}
	/**
	* Sets default options for queries whose query key partially matches the given `queryKey`.
	*
	* If several registered query defaults match a given query key, they are merged together in
	* registration order by {@link QueryClient#getQueryDefaults}, so register defaults from the
	* most generic key to the least generic one — more specific defaults should be registered
	* after more generic ones so they take precedence.
	* @param queryKey - The query key that query keys are partially matched against.
	* @param options - The default options applied to matching queries.
	* @example
	* ```ts
	* queryClient.setQueryDefaults(['posts'], { queryFn: fetchPosts })
	*
	* await queryClient.query({ queryKey: ['posts'] })
	* ```
	*/
	setQueryDefaults(queryKey, options) {
		this.#queryDefaults.set(hashKey(queryKey), {
			queryKey,
			defaultOptions: options
		});
	}
	/**
	* Returns the default options registered for queries whose query key partially matches the
	* given `queryKey`, via {@link QueryClient#setQueryDefaults}. If multiple registered defaults
	* match, they are merged together in registration order.
	* @param queryKey - The query key to look up registered defaults for.
	* @returns The merged default options of every registration that matches, or an empty object if
	* none match.
	* @example
	* ```ts
	* const defaultOptions = queryClient.getQueryDefaults(['posts'])
	* ```
	*/
	getQueryDefaults(queryKey) {
		const defaults = [...this.#queryDefaults.values()];
		const result = {};
		defaults.forEach((queryDefault) => {
			if (partialMatchKey(queryKey, queryDefault.queryKey)) Object.assign(result, queryDefault.defaultOptions);
		});
		return result;
	}
	/**
	* Sets default options for mutations whose mutation key partially matches the given
	* `mutationKey`. As with {@link QueryClient#setQueryDefaults}, the order of registration
	* matters when several registered defaults match the same mutation key.
	* @param mutationKey - The mutation key that mutation keys are partially matched against.
	* @param options - The default options applied to matching mutations.
	* @see {@link QueryClient#getMutationDefaults}
	* @example
	* ```ts
	* queryClient.setMutationDefaults(['addPost'], { mutationFn: addPost })
	* ```
	*/
	setMutationDefaults(mutationKey, options) {
		this.#mutationDefaults.set(hashKey(mutationKey), {
			mutationKey,
			defaultOptions: options
		});
	}
	/**
	* Returns the default options registered for mutations whose mutation key partially matches
	* the given `mutationKey`, via {@link QueryClient#setMutationDefaults}. If multiple registered
	* defaults match, they are merged together in registration order.
	* @param mutationKey - The mutation key to look up registered defaults for.
	* @returns The merged default options of every registration that matches, or an empty object if
	* none match.
	* @example
	* ```ts
	* const defaultOptions = queryClient.getMutationDefaults(['addPost'])
	* ```
	*/
	getMutationDefaults(mutationKey) {
		const defaults = [...this.#mutationDefaults.values()];
		const result = {};
		defaults.forEach((queryDefault) => {
			if (partialMatchKey(mutationKey, queryDefault.mutationKey)) Object.assign(result, queryDefault.defaultOptions);
		});
		return result;
	}
	/**
	* Called by framework adapters (e.g. inside `useQuery`) to resolve the options passed by the
	* caller into their final, defaulted form: merging the client's own `defaultOptions.queries`,
	* then `queryClient.setQueryDefaults` for the given `queryKey`, then the caller's options on
	* top. A no-op if the options are already defaulted (`_defaulted: true`).
	* @param options - The query options passed by the caller.
	* @returns The defaulted options, with `queryHash` and dependent defaults (e.g.
	* `refetchOnReconnect`) filled in.
	*/
	defaultQueryOptions(options) {
		if (options._defaulted) return options;
		const defaultedOptions = {
			...this.#defaultOptions.queries,
			...this.getQueryDefaults(options.queryKey),
			...options,
			_defaulted: true
		};
		if (!defaultedOptions.queryHash) defaultedOptions.queryHash = hashQueryKeyByOptions(defaultedOptions.queryKey, defaultedOptions);
		if (defaultedOptions.refetchOnReconnect === void 0) defaultedOptions.refetchOnReconnect = defaultedOptions.networkMode !== "always";
		if (defaultedOptions.throwOnError === void 0) defaultedOptions.throwOnError = !!defaultedOptions.suspense;
		if (!defaultedOptions.networkMode && defaultedOptions.persister) defaultedOptions.networkMode = "offlineFirst";
		if (defaultedOptions.queryFn === skipToken) defaultedOptions.enabled = false;
		return defaultedOptions;
	}
	/**
	* The mutation counterpart of {@link QueryClient#defaultQueryOptions}. Called by framework
	* adapters (e.g. inside `useMutation`) to merge the client's `defaultOptions.mutations`, then
	* `queryClient.setMutationDefaults` for the given `mutationKey`, then the caller's options on
	* top. A no-op if the options are already defaulted (`_defaulted: true`).
	* @param options - The mutation options passed by the caller.
	* @returns The defaulted options.
	*/
	defaultMutationOptions(options) {
		if (options?._defaulted) return options;
		return {
			...this.#defaultOptions.mutations,
			...options?.mutationKey && this.getMutationDefaults(options.mutationKey),
			...options,
			_defaulted: true
		};
	}
	/**
	* Clears both the query cache and the mutation cache this client is connected to.
	* This clears their garbage collection timers and cancels in-flight query fetches.
	* Running mutations continue to execute.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* queryClient.clear()
	* ```
	*/
	clear() {
		this.#queryCache.clear();
		this.#mutationCache.clear();
	}
};
// src/services/apiConfig.ts
var ApiConfigError = class extends Error {
	constructor(code, message) {
		super(message);
		this.name = "ApiConfigError";
		this.code = code;
	}
};
/**
* Returns true when running inside a native Capacitor WebView shell (Android/iOS).
* Safely returns false in standard browsers, SSR, and Node/Vitest environments.
*/
function isNativeCapacitorPlatform() {
	if (typeof window === "undefined") return false;
	const cap = window.Capacitor;
	if (!cap) return false;
	if (typeof cap.isNativePlatform === "function") try {
		return Boolean(cap.isNativePlatform());
	} catch {
		return false;
	}
	return false;
}
/**
* Normalizes and validates an optional API base URL.
* - Empty/unset returns '' so web/PWA builds continue using relative `/api/...` paths.
* - When configured, strictly enforces an HTTPS origin with no credentials, path, query, or hash.
*/
function normalizeApiBaseUrl(raw) {
	if (typeof raw !== "string") return "";
	const trimmed = raw.trim();
	if (!trimmed) return "";
	let parsed;
	try {
		parsed = new URL(trimmed);
	} catch {
		throw new ApiConfigError("INVALID_API_BASE_URL", "VITE_API_BASE_URL must be a valid HTTPS origin (for example, https://api.example.com).");
	}
	if (parsed.username || parsed.password) throw new ApiConfigError("INVALID_API_BASE_URL", "VITE_API_BASE_URL must not contain embedded credentials.");
	if (parsed.protocol !== "https:") throw new ApiConfigError("INSECURE_API_BASE_URL", "VITE_API_BASE_URL must use HTTPS. Cleartext HTTP API endpoints are not allowed.");
	if (parsed.search || parsed.hash) throw new ApiConfigError("INVALID_API_BASE_URL", "VITE_API_BASE_URL must not include query parameters or hash fragments.");
	if (parsed.pathname !== "/" && parsed.pathname !== "") throw new ApiConfigError("INVALID_API_BASE_URL", "VITE_API_BASE_URL must be an origin only without a path prefix (for example, https://api.example.com).");
	return parsed.origin;
}
/**
* Reads the build-time configured HTTPS backend origin, if any.
*/
function getConfiguredApiBaseUrl() {
	return normalizeApiBaseUrl({
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": false
	}.VITE_API_BASE_URL);
}
/**
* Resolves a root-relative API path against the configured backend URL.
* - Web/PWA with unset VITE_API_BASE_URL returns the exact relative path unchanged.
* - Configured HTTPS VITE_API_BASE_URL prefixes the path with the normalized HTTPS origin.
* - Native Capacitor runtime without VITE_API_BASE_URL fails explicitly instead of hitting https://localhost/api.
*/
function resolveApiUrl(path, options) {
	if (typeof path !== "string" || !path) throw new ApiConfigError("INVALID_API_PATH", "API request path must be a non-empty root-relative path.");
	if (path.startsWith("//") || !path.startsWith("/")) throw new ApiConfigError("INVALID_API_PATH", "API request path must be a root-relative path starting with a single slash.");
	const isNative = options?.isNative ?? isNativeCapacitorPlatform();
	const baseUrl = options && Object.prototype.hasOwnProperty.call(options, "apiBaseUrl") ? normalizeApiBaseUrl(options.apiBaseUrl) : getConfiguredApiBaseUrl();
	if (!baseUrl) {
		if (isNative) throw new ApiConfigError("API_BASE_URL_REQUIRED", "Android builds require an HTTPS VITE_API_BASE_URL pointing to the DailyDoodh backend.");
		return path;
	}
	return `${baseUrl}${path}`;
}
// node_modules/@capacitor/core/dist/index.js
/*! Capacitor: https://capacitorjs.com/ - MIT License */
var ExceptionCode;
(function(ExceptionCode) {
	/**
	* API is not implemented.
	*
	* This usually means the API can't be used because it is not implemented for
	* the current platform.
	*/
	ExceptionCode["Unimplemented"] = "UNIMPLEMENTED";
	/**
	* API is not available.
	*
	* This means the API can't be used right now because:
	*   - it is currently missing a prerequisite, such as network connectivity
	*   - it requires a particular platform or browser version
	*/
	ExceptionCode["Unavailable"] = "UNAVAILABLE";
})(ExceptionCode || (ExceptionCode = {}));
var CapacitorException = class extends Error {
	constructor(message, code, data) {
		super(message);
		this.message = message;
		this.code = code;
		this.data = data;
	}
};
var getPlatformId = (win) => {
	var _a, _b;
	if (win === null || win === void 0 ? void 0 : win.androidBridge) return "android";
	else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) return "ios";
	else return "web";
};
var createCapacitor = (win) => {
	const capCustomPlatform = win.CapacitorCustomPlatform || null;
	const cap = win.Capacitor || {};
	const Plugins = cap.Plugins = cap.Plugins || {};
	const getPlatform = () => {
		return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
	};
	const isNativePlatform = () => getPlatform() !== "web";
	const isPluginAvailable = (pluginName) => {
		const plugin = registeredPlugins.get(pluginName);
		if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) return true;
		if (getPluginHeader(pluginName)) return true;
		return false;
	};
	const getPluginHeader = (pluginName) => {
		var _a;
		return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
	};
	const handleError = (err) => win.console.error(err);
	const registeredPlugins = /* @__PURE__ */ new Map();
	const registerPlugin = (pluginName, jsImplementations = {}) => {
		const registeredPlugin = registeredPlugins.get(pluginName);
		if (registeredPlugin) {
			console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
			return registeredPlugin.proxy;
		}
		const platform = getPlatform();
		const pluginHeader = getPluginHeader(pluginName);
		let jsImplementation;
		const loadPluginImplementation = async () => {
			if (!jsImplementation && platform in jsImplementations) jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
			else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
			return jsImplementation;
		};
		const createPluginMethod = (impl, prop) => {
			var _a, _b;
			if (pluginHeader) {
				const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
				if (methodHeader) {
					if (methodHeader.rtype === "promise") return (options) => cap.nativePromise(pluginName, prop.toString(), options);
					else return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
				} else if (impl) return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
			} else if (impl) return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
			else throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
		};
		const createPluginMethodWrapper = (prop) => {
			let remove;
			const wrapper = (...args) => {
				const p = loadPluginImplementation().then((impl) => {
					const fn = createPluginMethod(impl, prop);
					if (fn) {
						const p = fn(...args);
						remove = p === null || p === void 0 ? void 0 : p.remove;
						return p;
					} else throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
				});
				if (prop === "addListener") p.remove = async () => remove();
				return p;
			};
			wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
			Object.defineProperty(wrapper, "name", {
				value: prop,
				writable: false,
				configurable: false
			});
			return wrapper;
		};
		const addListener = createPluginMethodWrapper("addListener");
		const removeListener = createPluginMethodWrapper("removeListener");
		const addListenerNative = (eventName, callback) => {
			const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
			const remove = async () => {
				const callbackId = await call;
				await removeListener({
					eventName,
					callbackId
				});
			};
			const p = new Promise((resolve) => call.then(() => resolve({ remove })));
			p.remove = async () => {
				console.warn(`Using addListener() without 'await' is deprecated.`);
				await remove();
			};
			return p;
		};
		const proxy = new Proxy({}, { get(_, prop) {
			switch (prop) {
				case "$$typeof": return;
				case "toJSON": return () => ({});
				case "addListener": return pluginHeader ? addListenerNative : addListener;
				case "removeListener": return removeListener;
				default: return createPluginMethodWrapper(prop);
			}
		} });
		Plugins[pluginName] = proxy;
		registeredPlugins.set(pluginName, {
			name: pluginName,
			proxy,
			platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
		});
		return proxy;
	};
	if (!cap.convertFileSrc) cap.convertFileSrc = (filePath) => filePath;
	cap.getPlatform = getPlatform;
	cap.handleError = handleError;
	cap.isNativePlatform = isNativePlatform;
	cap.isPluginAvailable = isPluginAvailable;
	cap.registerPlugin = registerPlugin;
	cap.Exception = CapacitorException;
	cap.DEBUG = !!cap.DEBUG;
	cap.isLoggingEnabled = !!cap.isLoggingEnabled;
	return cap;
};
var initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
var Capacitor = /*#__PURE__*/ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
var registerPlugin = Capacitor.registerPlugin;
/**
* Base class web plugins should extend.
*/
var WebPlugin = class {
	constructor() {
		this.listeners = {};
		this.retainedEventArguments = {};
		this.windowListeners = {};
	}
	addListener(eventName, listenerFunc) {
		let firstListener = false;
		if (!this.listeners[eventName]) {
			this.listeners[eventName] = [];
			firstListener = true;
		}
		this.listeners[eventName].push(listenerFunc);
		const windowListener = this.windowListeners[eventName];
		if (windowListener && !windowListener.registered) this.addWindowListener(windowListener);
		if (firstListener) this.sendRetainedArgumentsForEvent(eventName);
		const remove = async () => this.removeListener(eventName, listenerFunc);
		return Promise.resolve({ remove });
	}
	async removeAllListeners() {
		this.listeners = {};
		for (const listener in this.windowListeners) this.removeWindowListener(this.windowListeners[listener]);
		this.windowListeners = {};
	}
	notifyListeners(eventName, data, retainUntilConsumed) {
		const listeners = this.listeners[eventName];
		if (!listeners) {
			if (retainUntilConsumed) {
				let args = this.retainedEventArguments[eventName];
				if (!args) args = [];
				args.push(data);
				this.retainedEventArguments[eventName] = args;
			}
			return;
		}
		listeners.forEach((listener) => listener(data));
	}
	hasListeners(eventName) {
		var _a;
		return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
	}
	registerWindowListener(windowEventName, pluginEventName) {
		this.windowListeners[pluginEventName] = {
			registered: false,
			windowEventName,
			pluginEventName,
			handler: (event) => {
				this.notifyListeners(pluginEventName, event);
			}
		};
	}
	unimplemented(msg = "not implemented") {
		return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
	}
	unavailable(msg = "not available") {
		return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
	}
	async removeListener(eventName, listenerFunc) {
		const listeners = this.listeners[eventName];
		if (!listeners) return;
		const index = listeners.indexOf(listenerFunc);
		if (index !== -1) this.listeners[eventName].splice(index, 1);
		if (!this.listeners[eventName].length) this.removeWindowListener(this.windowListeners[eventName]);
	}
	addWindowListener(handle) {
		window.addEventListener(handle.windowEventName, handle.handler);
		handle.registered = true;
	}
	removeWindowListener(handle) {
		if (!handle) return;
		window.removeEventListener(handle.windowEventName, handle.handler);
		handle.registered = false;
	}
	sendRetainedArgumentsForEvent(eventName) {
		const args = this.retainedEventArguments[eventName];
		if (!args) return;
		delete this.retainedEventArguments[eventName];
		args.forEach((arg) => {
			this.notifyListeners(eventName, arg);
		});
	}
};
/******** END WEB VIEW PLUGIN ********/
/******** COOKIES PLUGIN ********/
/**
* Safely web encode a string value (inspired by js-cookie)
* @param str The string value to encode
*/
var encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
/**
* Safely web decode a string value (inspired by js-cookie)
* @param str The string value to decode
*/
var decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
var CapacitorCookiesPluginWeb = class extends WebPlugin {
	async getCookies() {
		const cookies = document.cookie;
		const cookieMap = {};
		cookies.split(";").forEach((cookie) => {
			if (cookie.length <= 0) return;
			let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
			key = decode(key).trim();
			value = decode(value).trim();
			cookieMap[key] = value;
		});
		return cookieMap;
	}
	async setCookie(options) {
		try {
			const encodedKey = encode(options.key);
			const encodedValue = encode(options.value);
			const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
			const path = (options.path || "/").replace("path=", "");
			const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
			document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async deleteCookie(options) {
		try {
			document.cookie = `${options.key}=; Max-Age=0`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearCookies() {
		try {
			const cookies = document.cookie.split(";") || [];
			for (const cookie of cookies) document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearAllCookies() {
		try {
			await this.clearCookies();
		} catch (error) {
			return Promise.reject(error);
		}
	}
};
registerPlugin("CapacitorCookies", { web: () => new CapacitorCookiesPluginWeb() });
/**
* Read in a Blob value and return it as a base64 string
* @param blob The blob value to convert to a base64 string
*/
var readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
	const reader = new FileReader();
	reader.onload = () => {
		const base64String = reader.result;
		resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
	};
	reader.onerror = (error) => reject(error);
	reader.readAsDataURL(blob);
});
/**
* Normalize an HttpHeaders map by lowercasing all of the values
* @param headers The HttpHeaders object to normalize
*/
var normalizeHttpHeaders = (headers = {}) => {
	const originalKeys = Object.keys(headers);
	return Object.keys(headers).map((k) => k.toLocaleLowerCase()).reduce((acc, key, index) => {
		acc[key] = headers[originalKeys[index]];
		return acc;
	}, {});
};
/**
* Builds a string of url parameters that
* @param params A map of url parameters
* @param shouldEncode true if you should encodeURIComponent() the values (true by default)
*/
var buildUrlParams = (params, shouldEncode = true) => {
	if (!params) return null;
	return Object.entries(params).reduce((accumulator, entry) => {
		const [key, value] = entry;
		let encodedValue;
		let item;
		if (Array.isArray(value)) {
			item = "";
			value.forEach((str) => {
				encodedValue = shouldEncode ? encodeURIComponent(str) : str;
				item += `${key}=${encodedValue}&`;
			});
			item.slice(0, -1);
		} else {
			encodedValue = shouldEncode ? encodeURIComponent(value) : value;
			item = `${key}=${encodedValue}`;
		}
		return `${accumulator}&${item}`;
	}, "").substr(1);
};
/**
* Build the RequestInit object based on the options passed into the initial request
* @param options The Http plugin options
* @param extra Any extra RequestInit values
*/
var buildRequestInit = (options, extra = {}) => {
	const output = Object.assign({
		method: options.method || "GET",
		headers: options.headers
	}, extra);
	const type = normalizeHttpHeaders(options.headers)["content-type"] || "";
	if (typeof options.data === "string") output.body = options.data;
	else if (type.includes("application/x-www-form-urlencoded")) {
		const params = new URLSearchParams();
		for (const [key, value] of Object.entries(options.data || {})) params.set(key, value);
		output.body = params.toString();
	} else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
		const form = new FormData();
		if (options.data instanceof FormData) options.data.forEach((value, key) => {
			form.append(key, value);
		});
		else for (const key of Object.keys(options.data)) form.append(key, options.data[key]);
		output.body = form;
		const headers = new Headers(output.headers);
		headers.delete("content-type");
		output.headers = headers;
	} else if (type.includes("application/json") || typeof options.data === "object") output.body = JSON.stringify(options.data);
	return output;
};
var CapacitorHttpPluginWeb = class extends WebPlugin {
	/**
	* Perform an Http request given a set of options
	* @param options Options to build the HTTP request
	*/
	async request(options) {
		const requestInit = buildRequestInit(options, options.webFetchExtra);
		const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
		const url = urlParams ? `${options.url}?${urlParams}` : options.url;
		const response = await fetch(url, requestInit);
		const contentType = response.headers.get("content-type") || "";
		let { responseType = "text" } = response.ok ? options : {};
		if (contentType.includes("application/json")) responseType = "json";
		let data;
		let blob;
		switch (responseType) {
			case "arraybuffer":
			case "blob":
				blob = await response.blob();
				data = await readBlobAsBase64(blob);
				break;
			case "json":
				data = await response.json();
				break;
			default: data = await response.text();
		}
		const headers = {};
		response.headers.forEach((value, key) => {
			headers[key] = value;
		});
		return {
			data,
			headers,
			status: response.status,
			url: response.url
		};
	}
	/**
	* Perform an Http GET request given a set of options
	* @param options Options to build the HTTP request
	*/
	async get(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
	}
	/**
	* Perform an Http POST request given a set of options
	* @param options Options to build the HTTP request
	*/
	async post(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
	}
	/**
	* Perform an Http PUT request given a set of options
	* @param options Options to build the HTTP request
	*/
	async put(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
	}
	/**
	* Perform an Http PATCH request given a set of options
	* @param options Options to build the HTTP request
	*/
	async patch(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
	}
	/**
	* Perform an Http DELETE request given a set of options
	* @param options Options to build the HTTP request
	*/
	async delete(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
	}
};
registerPlugin("CapacitorHttp", { web: () => new CapacitorHttpPluginWeb() });
/******** END HTTP PLUGIN ********/
/******** SYSTEM BARS PLUGIN ********/
/**
* Available status bar styles.
*/
var SystemBarsStyle;
(function(SystemBarsStyle) {
	/**
	* Light system bar content on a dark background.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Dark"] = "DARK";
	/**
	* For dark system bar content on a light background.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Light"] = "LIGHT";
	/**
	* The style is based on the device appearance or the underlying content.
	* If the device is using Dark mode, the system bars content will be light.
	* If the device is using Light mode, the system bars content will be dark.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Default"] = "DEFAULT";
})(SystemBarsStyle || (SystemBarsStyle = {}));
/**
* Available system bar types.
*/
var SystemBarType;
(function(SystemBarType) {
	/**
	* The top status bar on both Android and iOS.
	*
	* @since 8.0.0
	*/
	SystemBarType["StatusBar"] = "StatusBar";
	/**
	* The navigation bar (or gesture bar on iOS) on both Android and iOS.
	*
	* @since 8.0.0
	*/
	SystemBarType["NavigationBar"] = "NavigationBar";
})(SystemBarType || (SystemBarType = {}));
var SystemBarsPluginWeb = class extends WebPlugin {
	async setStyle() {
		this.unavailable("not available for web");
	}
	async setAnimation() {
		this.unavailable("not available for web");
	}
	async show() {
		this.unavailable("not available for web");
	}
	async hide() {
		this.unavailable("not available for web");
	}
};
registerPlugin("SystemBars", { web: () => new SystemBarsPluginWeb() });
// src/services/nativeAuthSession.ts
var SecureAuthStorage = registerPlugin("SecureAuthStorage");
var DEFAULT_EXPIRY_SKEW_MS = 3e4;
var AUTH_FAILURE_STATUSES = /* @__PURE__ */ new Set([401, 403]);
var NATIVE_REFRESH_TIMEOUT_MS = 15e3;
function getConfiguredAndroidAuthMode() {
	return {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": false
	}.VITE_ANDROID_AUTH_MODE?.trim().toLowerCase() === "native" ? "native" : "cookie";
}
function isNativeTokenAuthActive() {
	return isNativeCapacitorPlatform() && getConfiguredAndroidAuthMode() === "native";
}
/**
* Factory for the platform-aware native session controller.
* - Holds the short-lived access token strictly in JS memory (never localStorage/sessionStorage/IndexedDB).
* - Stores only the opaque rotating refresh credential in Android Keystore via SecureAuthStorage.
* - Coalesces concurrent refreshes into a single-flight promise to avoid false replay detection.
* - Never clears stored credentials on transient network failures or 5xx errors.
*/
function createNativeAuthSessionController(deps) {
	let memoryAccessToken = null;
	let memoryAccessExpiresAtMs = 0;
	let inFlightRefresh = null;
	let sessionGeneration = 0;
	const now = deps.now ?? (() => Date.now());
	function clearMemory() {
		memoryAccessToken = null;
		memoryAccessExpiresAtMs = 0;
	}
	async function clearAll() {
		sessionGeneration += 1;
		clearMemory();
		try {
			await deps.storage.clearRefreshToken();
		} catch {}
	}
	async function setTokens(bundle) {
		sessionGeneration += 1;
		await deps.storage.setRefreshToken({ value: bundle.refreshToken });
		memoryAccessToken = bundle.accessToken;
		const parsedExpiry = Date.parse(bundle.accessTokenExpiresAt);
		memoryAccessExpiresAtMs = Number.isFinite(parsedExpiry) ? parsedExpiry : now() + Math.max(0, bundle.accessTokenExpiresInSeconds - 15) * 1e3;
	}
	function getMemoryAccessToken() {
		return memoryAccessToken;
	}
	function isAccessTokenFresh(skewMs = DEFAULT_EXPIRY_SKEW_MS) {
		if (!memoryAccessToken) return false;
		return memoryAccessExpiresAtMs - now() > skewMs;
	}
	async function hasStoredRefreshToken() {
		try {
			const res = await deps.storage.getRefreshToken();
			return Boolean(res?.value);
		} catch {
			return false;
		}
	}
	async function executeRefresh() {
		const startGen = sessionGeneration;
		let storedRefreshToken = null;
		try {
			storedRefreshToken = (await deps.storage.getRefreshToken())?.value ?? null;
		} catch {
			return {
				ok: false,
				reason: "CONFIG_ERROR",
				code: "KEYSTORE_UNAVAILABLE",
				message: "Secure device storage is temporarily unavailable."
			};
		}
		if (!storedRefreshToken) {
			clearMemory();
			return {
				ok: false,
				reason: "UNAUTHENTICATED",
				statusCode: 401,
				code: "UNAUTHENTICATED"
			};
		}
		let response;
		try {
			response = await deps.refreshRequest(storedRefreshToken);
		} catch {
			return {
				ok: false,
				reason: "NETWORK_ERROR",
				statusCode: 0,
				code: "NETWORK_ERROR",
				message: "Unable to reach the server right now. Please retry."
			};
		}
		if (startGen !== sessionGeneration) return {
			ok: false,
			reason: "SESSION_INVALIDATED",
			statusCode: 401,
			code: "SESSION_CHANGED"
		};
		if (response.status >= 500) return {
			ok: false,
			reason: "NETWORK_ERROR",
			statusCode: response.status,
			code: "SERVICE_UNAVAILABLE",
			message: "Server is temporarily unavailable. Please retry."
		};
		let json = null;
		try {
			json = await response.json();
		} catch {
			json = null;
		}
		if (AUTH_FAILURE_STATUSES.has(response.status) || json?.success === false) {
			const code = json?.error?.code ?? "SESSION_EXPIRED";
			const message = json?.error?.message;
			if (AUTH_FAILURE_STATUSES.has(response.status)) {
				await clearAll();
				deps.onUnauthorized?.({
					code,
					message
				});
			}
			return {
				ok: false,
				reason: "SESSION_INVALIDATED",
				statusCode: response.status,
				code,
				message
			};
		}
		const bundle = json?.data?.auth;
		if (!response.ok || !bundle?.accessToken || !bundle?.refreshToken) return {
			ok: false,
			reason: "NETWORK_ERROR",
			statusCode: response.status,
			code: "INVALID_RESPONSE",
			message: "Received an unexpected authentication response."
		};
		try {
			await deps.storage.setRefreshToken({ value: bundle.refreshToken });
		} catch {
			return {
				ok: false,
				reason: "CONFIG_ERROR",
				code: "KEYSTORE_WRITE_FAILED",
				message: "Unable to save session securely on this device."
			};
		}
		memoryAccessToken = bundle.accessToken;
		const parsedExpiry = Date.parse(bundle.accessTokenExpiresAt);
		memoryAccessExpiresAtMs = Number.isFinite(parsedExpiry) ? parsedExpiry : now() + Math.max(0, bundle.accessTokenExpiresInSeconds - 15) * 1e3;
		return {
			ok: true,
			payload: json?.data
		};
	}
	function refreshSession() {
		if (inFlightRefresh) return inFlightRefresh;
		inFlightRefresh = executeRefresh().finally(() => {
			inFlightRefresh = null;
		});
		return inFlightRefresh;
	}
	async function ensureFreshAccessToken() {
		if (isAccessTokenFresh()) return { ok: true };
		return refreshSession();
	}
	async function logout() {
		const accessToken = memoryAccessToken;
		let refreshToken = null;
		try {
			refreshToken = (await deps.storage.getRefreshToken())?.value ?? null;
		} catch {
			refreshToken = null;
		}
		await clearAll();
		try {
			await deps.logoutRequest(accessToken, refreshToken);
		} catch {}
	}
	return {
		getMemoryAccessToken,
		isAccessTokenFresh,
		hasStoredRefreshToken,
		setTokens,
		clearMemory,
		clearAll,
		refreshSession,
		ensureFreshAccessToken,
		logout
	};
}
var nativeUnauthorizedBridge = null;
function setNativeUnauthorizedBridge(handler) {
	nativeUnauthorizedBridge = handler;
}
var nativeAuthSession = createNativeAuthSessionController({
	storage: SecureAuthStorage,
	async refreshRequest(refreshToken) {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), NATIVE_REFRESH_TIMEOUT_MS);
		try {
			return await fetch(resolveApiUrl("/api/auth/native/refresh"), {
				method: "POST",
				credentials: "omit",
				signal: controller.signal,
				headers: {
					Accept: "application/json",
					"Content-Type": "application/json",
					"X-Requested-With": "DailyDoodh"
				},
				body: JSON.stringify({ refreshToken })
			});
		} finally {
			clearTimeout(timer);
		}
	},
	async logoutRequest(accessToken, refreshToken) {
		const headers = {
			Accept: "application/json",
			"Content-Type": "application/json",
			"X-Requested-With": "DailyDoodh"
		};
		if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
		await fetch(resolveApiUrl("/api/auth/native/logout"), {
			method: "POST",
			credentials: "omit",
			headers,
			body: JSON.stringify({ refreshToken: refreshToken ?? void 0 })
		});
	},
	onUnauthorized(info) {
		nativeUnauthorizedBridge?.(info);
	}
});
function getAuthFetchCredentials() {
	return isNativeTokenAuthActive() ? "omit" : "include";
}
async function applyAuthHeadersForFetch(headers, path) {
	if (!isNativeTokenAuthActive()) return headers;
	if (!(path.startsWith("/api/auth/native/login") || path.startsWith("/api/auth/native/customer/login") || path.startsWith("/api/auth/native/refresh") || path.startsWith("/api/auth/native/logout") || path.startsWith("/api/health") || path.startsWith("/api/ready"))) {
		if (!nativeAuthSession.isAccessTokenFresh()) await nativeAuthSession.ensureFreshAccessToken();
		const token = nativeAuthSession.getMemoryAccessToken();
		if (token) headers.set("Authorization", `Bearer ${token}`);
	}
	return headers;
}
// src/services/apiClient.ts
var ApiClientError = class extends Error {
	constructor(statusCode, code, message, details) {
		super(message);
		this.name = "ApiClientError";
		this.statusCode = statusCode;
		this.code = code;
		this.details = details;
	}
};
var unauthorizedHandler = null;
function setUnauthorizedHandler(handler) {
	unauthorizedHandler = handler;
}
function notifyUnauthorizedResponse(status, path, code) {
	if (status === 401 && !path.startsWith("/api/auth/login") && !path.startsWith("/api/auth/customer/login") && !path.startsWith("/api/auth/native/login") && !path.startsWith("/api/auth/native/customer/login") && !path.startsWith("/api/auth/native/refresh") && !path.startsWith("/api/auth/me")) unauthorizedHandler?.({
		path,
		code
	});
}
var TRANSIENT_RETRY_DELAY_MS = 700;
var RETRYABLE_GATEWAY_STATUSES = /* @__PURE__ */ new Set([
	502,
	503,
	504
]);
var sessionEpoch = 0;
var inFlightGetRequests = /* @__PURE__ */ new Map();
var activeInternalControllers = /* @__PURE__ */ new Set();
var activeSlowGetIds = /* @__PURE__ */ new Set();
var nextSlowGetId = 1;
var coldStartListeners = /* @__PURE__ */ new Set();
function subscribeColdStartStatus(listener) {
	coldStartListeners.add(listener);
	listener(activeSlowGetIds.size > 0);
	return () => {
		coldStartListeners.delete(listener);
	};
}
function notifyColdStartListeners() {
	const waking = activeSlowGetIds.size > 0;
	for (const listener of coldStartListeners) listener(waking);
}
function isSessionBoundaryPath(path) {
	return path.startsWith("/api/health") || path.startsWith("/api/ready") || path.startsWith("/api/auth/login") || path.startsWith("/api/auth/logout");
}
function isIdempotentReadMethod(method) {
	const normalized = (method ?? "GET").toUpperCase();
	return normalized === "GET" || normalized === "HEAD";
}
function resetApiClientSessionState() {
	sessionEpoch += 1;
	inFlightGetRequests.clear();
	activeSlowGetIds.clear();
	notifyColdStartListeners();
	for (const controller of activeInternalControllers) try {
		controller.abort();
	} catch {}
	activeInternalControllers.clear();
}
function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
async function fetchWithTimeout(path, options, timeoutMs) {
	const externalSignal = options.signal;
	if (externalSignal?.aborted) throw new ApiClientError(0, "REQUEST_ABORTED", "Request was cancelled.");
	const controller = externalSignal ? null : new AbortController();
	if (controller) activeInternalControllers.add(controller);
	let timedOut = false;
	let timer;
	const { timeoutMs: _timeoutMs, disableRetry: _disableRetry, disableDedup: _disableDedup, ...fetchInit } = options;
	const requestUrl = resolveApiUrl(path);
	const credentials = getAuthFetchCredentials();
	try {
		if (externalSignal) {
			const fetchPromise = fetch(requestUrl, {
				...fetchInit,
				signal: externalSignal,
				credentials
			});
			const timeoutPromise = new Promise((_resolve, reject) => {
				timer = setTimeout(() => {
					timedOut = true;
					reject(new ApiClientError(504, "REQUEST_TIMEOUT", "Server took too long to respond. Please check your connection and retry."));
				}, timeoutMs);
			});
			return await Promise.race([fetchPromise, timeoutPromise]);
		}
		timer = setTimeout(() => {
			timedOut = true;
			controller.abort();
		}, timeoutMs);
		return await fetch(requestUrl, {
			...fetchInit,
			signal: controller.signal,
			credentials
		});
	} catch (err) {
		if (timedOut) throw new ApiClientError(504, "REQUEST_TIMEOUT", "Server took too long to respond. Please check your connection and retry.");
		if (externalSignal?.aborted) throw new ApiClientError(0, "REQUEST_ABORTED", "Request was cancelled.");
		throw err;
	} finally {
		if (controller) activeInternalControllers.delete(controller);
		if (timer !== void 0) clearTimeout(timer);
	}
}
async function apiRequest(path, options = {}) {
	const requestEpoch = sessionEpoch;
	const sessionBound = !isSessionBoundaryPath(path);
	const method = (options.method ?? "GET").toUpperCase();
	const isSafeRead = isIdempotentReadMethod(method);
	const canDedup = isSafeRead && !options.disableDedup && !options.signal && !options.headers && !options.body;
	if (canDedup) {
		const existing = inFlightGetRequests.get(path);
		if (existing && existing.epoch === requestEpoch) return existing.promise;
	}
	const assertSameSession = () => {
		if (sessionBound && requestEpoch !== sessionEpoch) throw new ApiClientError(401, "SESSION_CHANGED", "Session changed while request was in progress.");
	};
	const execute = async () => {
		assertSameSession();
		if (options.signal?.aborted) throw new ApiClientError(0, "REQUEST_ABORTED", "Request was cancelled.");
		const headers = new Headers(options.headers);
		headers.set("Accept", "application/json");
		headers.set("X-Requested-With", "DailyDoodh");
		if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
		const timeoutMs = options.timeoutMs ?? 25e3;
		const maxAttempts = isSafeRead && !options.disableRetry && !options.signal ? 2 : 1;
		const isAuthEntryPath = path.startsWith("/api/auth/login") || path.startsWith("/api/auth/customer/login") || path.startsWith("/api/auth/native/");
		let refreshedAfter401 = false;
		for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
			assertSameSession();
			if (isNativeTokenAuthActive()) {
				await applyAuthHeadersForFetch(headers, path);
				assertSameSession();
			}
			let response;
			try {
				response = await fetchWithTimeout(path, {
					...options,
					method,
					headers
				}, timeoutMs);
			} catch (err) {
				if (err instanceof ApiConfigError) throw new ApiClientError(0, err.code, err.message);
				assertSameSession();
				if (!Boolean(options.signal?.aborted) && isSafeRead && attempt < maxAttempts) {
					await sleep(TRANSIENT_RETRY_DELAY_MS);
					assertSameSession();
					continue;
				}
				if (err instanceof ApiClientError) throw err;
				throw new ApiClientError(0, "NETWORK_ERROR", err instanceof Error && err.message ? err.message : "Unable to reach the server. Please retry.");
			}
			assertSameSession();
			const contentType = response.headers.get("content-type") ?? "";
			if (isSafeRead && attempt < maxAttempts && RETRYABLE_GATEWAY_STATUSES.has(response.status) && !contentType.includes("application/json")) {
				await sleep(TRANSIENT_RETRY_DELAY_MS);
				assertSameSession();
				continue;
			}
			if (response.status === 401 && isNativeTokenAuthActive() && !isAuthEntryPath && isSafeRead && !refreshedAfter401) {
				refreshedAfter401 = true;
				const refreshResult = await nativeAuthSession.refreshSession();
				assertSameSession();
				if (refreshResult.ok) {
					await applyAuthHeadersForFetch(headers, path);
					const retryResponse = await fetchWithTimeout(path, {
						...options,
						method,
						headers
					}, timeoutMs);
					assertSameSession();
					response = retryResponse;
				} else if (refreshResult.reason === "NETWORK_ERROR") throw new ApiClientError(0, refreshResult.code ?? "NETWORK_ERROR", refreshResult.message ?? "Unable to reach the server. Please retry.");
			}
			if (!(response.headers.get("content-type") ?? "").includes("application/json")) throw new ApiClientError(response.status, "INVALID_RESPONSE", "Received an unexpected response from the server.");
			const payload = await response.json();
			assertSameSession();
			if (!response.ok || !payload.success) {
				const errorCode = payload.error?.code ?? "REQUEST_FAILED";
				notifyUnauthorizedResponse(response.status, path, errorCode);
				throw new ApiClientError(response.status, errorCode, payload.error?.message ?? "Request failed. Please try again.", payload.error?.details);
			}
			return {
				data: payload.data,
				meta: payload.meta
			};
		}
		throw new ApiClientError(500, "REQUEST_FAILED", "Request failed. Please try again.");
	};
	const runTracked = async () => {
		if (!isSafeRead) return execute();
		const slowId = nextSlowGetId++;
		let markedSlow = false;
		const slowTimer = setTimeout(() => {
			markedSlow = true;
			activeSlowGetIds.add(slowId);
			notifyColdStartListeners();
		}, 3500);
		try {
			return await execute();
		} finally {
			clearTimeout(slowTimer);
			if (markedSlow) {
				activeSlowGetIds.delete(slowId);
				notifyColdStartListeners();
			}
		}
	};
	if (!canDedup) return runTracked();
	let entry;
	const pending = runTracked().finally(() => {
		if (inFlightGetRequests.get(path) === entry) inFlightGetRequests.delete(path);
	});
	entry = {
		epoch: requestEpoch,
		promise: pending
	};
	inFlightGetRequests.set(path, entry);
	return pending;
}
// src/services/authApi.ts
var authApi = {
	async getHealth() {
		return (await apiRequest("/api/health")).data;
	},
	async login(identifier, password) {
		return (await apiRequest("/api/auth/login", {
			method: "POST",
			body: JSON.stringify({
				identifier,
				password
			})
		})).data;
	},
	async customerLogin(shopCode, mobile, password) {
		return (await apiRequest("/api/auth/customer/login", {
			method: "POST",
			body: JSON.stringify({
				shopCode,
				mobile,
				password
			})
		})).data;
	},
	async nativeLogin(identifier, password, deviceLabel) {
		return (await apiRequest("/api/auth/native/login", {
			method: "POST",
			body: JSON.stringify({
				identifier,
				password,
				deviceLabel
			})
		})).data;
	},
	async nativeCustomerLogin(shopCode, mobile, password, deviceLabel) {
		return (await apiRequest("/api/auth/native/customer/login", {
			method: "POST",
			body: JSON.stringify({
				shopCode,
				mobile,
				password,
				deviceLabel
			})
		})).data;
	},
	async logout() {
		await apiRequest("/api/auth/logout", { method: "POST" });
	},
	async getMe() {
		return (await apiRequest("/api/auth/me")).data;
	},
	async updatePreferences(preferredLocale) {
		return (await apiRequest("/api/auth/preferences", {
			method: "PATCH",
			body: JSON.stringify({ preferredLocale })
		})).data;
	},
	async changePassword(currentPassword, newPassword) {
		return (await apiRequest("/api/auth/change-password", {
			method: "POST",
			body: JSON.stringify({
				currentPassword,
				newPassword
			})
		})).data;
	}
};
// src/utils/posDraftCart.ts
var POS_DRAFT_CART_PREFIX = "dd_pos_draft_cart_v1:";
var memoryFallbackStore = /* @__PURE__ */ new Map();
function buildScopeKey(shopId, userId) {
	return `${POS_DRAFT_CART_PREFIX}${shopId}:${userId}`;
}
function getStorage() {
	try {
		if (typeof window !== "undefined" && window.sessionStorage) return window.sessionStorage;
	} catch {}
	return null;
}
function createEmptyPosDraftCart(shopId, userId) {
	return {
		scopeShopId: shopId,
		scopeUserId: userId,
		items: [],
		customerMode: "WALK_IN",
		customer: null,
		walkInLabel: "",
		discountMode: "NONE",
		discountInputValue: "",
		updatedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
}
function isValidDraftLine(line) {
	if (!line || typeof line !== "object") return false;
	const candidate = line;
	return typeof candidate.productId === "string" && candidate.productId.length > 0 && typeof candidate.name === "string" && typeof candidate.quantityBase === "number" && Number.isInteger(candidate.quantityBase) && candidate.quantityBase > 0 && typeof candidate.expectedUnitPricePaise === "number" && Number.isInteger(candidate.expectedUnitPricePaise) && candidate.expectedUnitPricePaise >= 0;
}
function loadPosDraftCart(shopId, userId) {
	if (!shopId || !userId) return createEmptyPosDraftCart("", "");
	const key = buildScopeKey(shopId, userId);
	const storage = getStorage();
	const raw = storage ? storage.getItem(key) : memoryFallbackStore.get(key) ?? null;
	if (!raw) return createEmptyPosDraftCart(shopId, userId);
	try {
		const parsed = JSON.parse(raw);
		if (parsed.scopeShopId !== shopId || parsed.scopeUserId !== userId) {
			clearPosDraftCart(shopId, userId);
			return createEmptyPosDraftCart(shopId, userId);
		}
		const items = Array.isArray(parsed.items) ? parsed.items.filter(isValidDraftLine) : [];
		const customerMode = parsed.customerMode === "REGISTERED" ? "REGISTERED" : "WALK_IN";
		const discountMode = parsed.discountMode === "FIXED_PAISE" || parsed.discountMode === "PERCENT" ? parsed.discountMode : "NONE";
		return {
			scopeShopId: shopId,
			scopeUserId: userId,
			items,
			customerMode,
			customer: customerMode === "REGISTERED" && parsed.customer && typeof parsed.customer._id === "string" && typeof parsed.customer.fullName === "string" ? parsed.customer : null,
			walkInLabel: typeof parsed.walkInLabel === "string" ? parsed.walkInLabel.slice(0, 80) : "",
			discountMode,
			discountInputValue: typeof parsed.discountInputValue === "string" ? parsed.discountInputValue : "",
			updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : (/* @__PURE__ */ new Date()).toISOString()
		};
	} catch {
		clearPosDraftCart(shopId, userId);
		return createEmptyPosDraftCart(shopId, userId);
	}
}
function savePosDraftCart(shopId, userId, state) {
	if (!shopId || !userId) return;
	const key = buildScopeKey(shopId, userId);
	const scopedPayload = {
		...state,
		scopeShopId: shopId,
		scopeUserId: userId,
		updatedAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	const serialized = JSON.stringify(scopedPayload);
	memoryFallbackStore.set(key, serialized);
	const storage = getStorage();
	if (storage) try {
		storage.setItem(key, serialized);
	} catch {}
}
function clearPosDraftCart(shopId, userId) {
	if (!shopId || !userId) return;
	const key = buildScopeKey(shopId, userId);
	memoryFallbackStore.delete(key);
	const storage = getStorage();
	if (storage) try {
		storage.removeItem(key);
	} catch {}
}
function clearAllPosDraftCarts() {
	memoryFallbackStore.clear();
	const storage = getStorage();
	if (!storage) return;
	try {
		const keysToRemove = [];
		for (let index = 0; index < storage.length; index += 1) {
			const key = storage.key(index);
			if (key && key.startsWith(POS_DRAFT_CART_PREFIX)) keysToRemove.push(key);
		}
		for (const key of keysToRemove) storage.removeItem(key);
	} catch {}
}
// src/features/auth/AuthContext.tsx
var import_jsx_runtime = require_jsx_runtime();
var AuthContext = (0, import_react.createContext)(null);
function assertRoleAllowedOnCurrentPlatform(role) {
	if (isNativeCapacitorPlatform() && role === "SUPER_ADMIN") throw new ApiClientError(403, "PLATFORM_ADMIN_WEB_ONLY", i18n.t("auth:login.errors.platformAdminWebOnly", { defaultValue: "Platform Admin access is only available on the web portal." }));
}
function AuthProvider({ children }) {
	const queryClient = useQueryClient();
	const [user, setUser] = (0, import_react.useState)(null);
	const [shop, setShop] = (0, import_react.useState)(null);
	const [subscriptionState, setSubscriptionState] = (0, import_react.useState)(null);
	const [moduleEntitlements, setModuleEntitlements] = (0, import_react.useState)(null);
	const [employeePermissions, setEmployeePermissions] = (0, import_react.useState)(null);
	const [employeeResponsibility, setEmployeeResponsibility] = (0, import_react.useState)(null);
	const [customerPortalEnabled, setCustomerPortalEnabled] = (0, import_react.useState)(false);
	const [isLoading, setIsLoading] = (0, import_react.useState)(true);
	const [sessionStatus, setSessionStatus] = (0, import_react.useState)("loading");
	const clearSessionState = (0, import_react.useCallback)(() => {
		resetApiClientSessionState();
		clearExplicitGuestLocaleChoice();
		clearAllPosDraftCarts();
		setUser(null);
		setShop(null);
		setSubscriptionState(null);
		setModuleEntitlements(null);
		setEmployeePermissions(null);
		setEmployeeResponsibility(null);
		setSessionStatus("unauthenticated");
		queryClient.clear();
	}, [queryClient]);
	(0, import_react.useEffect)(() => {
		setUnauthorizedHandler(() => {
			if (isNativeTokenAuthActive()) nativeAuthSession.clearAll();
			clearSessionState();
		});
		setNativeUnauthorizedBridge(() => {
			clearSessionState();
		});
		return () => {
			setUnauthorizedHandler(null);
			setNativeUnauthorizedBridge(null);
		};
	}, [clearSessionState]);
	const applySessionLocaleOnHydrate = (0, import_react.useCallback)(async (sessionUser, preferExplicitGuestChoice) => {
		const explicitGuest = preferExplicitGuestChoice ? consumeExplicitGuestLocaleChoice() : null;
		if (explicitGuest) {
			await changeAppLanguage(explicitGuest);
			if (explicitGuest !== sessionUser.preferredLocale) try {
				const updated = await authApi.updatePreferences(explicitGuest);
				setUser(updated.user);
			} catch {}
			return;
		}
		if (sessionUser.preferredLocale) {
			const normalized = normalizeLocale(sessionUser.preferredLocale);
			if (normalized !== getCurrentLocale()) await changeAppLanguage(normalized);
		}
	}, []);
	const hydrateSessionState = (0, import_react.useCallback)((session, preferExplicitGuestChoice) => {
		clearAllPosDraftCarts();
		queryClient.clear();
		setUser(session.user);
		setShop(session.shop);
		setSubscriptionState(session.subscriptionState ?? null);
		setModuleEntitlements(session.moduleEntitlements ?? null);
		setEmployeePermissions(session.employeePermissions ?? null);
		setEmployeeResponsibility(session.employeeResponsibility ?? null);
		if (typeof session.customerPortalEnabled === "boolean") setCustomerPortalEnabled(session.customerPortalEnabled);
		setSessionStatus("authenticated");
		setIsLoading(false);
		applySessionLocaleOnHydrate(session.user, preferExplicitGuestChoice);
	}, [applySessionLocaleOnHydrate, queryClient]);
	const refreshSession = (0, import_react.useCallback)(async () => {
		try {
			if (isNativeTokenAuthActive()) {
				if (!await nativeAuthSession.hasStoredRefreshToken()) {
					clearSessionState();
					return;
				}
				if (!nativeAuthSession.isAccessTokenFresh()) {
					const refreshed = await nativeAuthSession.refreshSession();
					if (!refreshed.ok) {
						if (refreshed.reason === "NETWORK_ERROR") {
							setSessionStatus((prev) => prev === "authenticated" ? "authenticated" : "service_unavailable");
							return;
						}
						if (refreshed.reason === "UNAUTHENTICATED" || refreshed.reason === "SESSION_INVALIDATED") {
							await nativeAuthSession.clearAll();
							clearSessionState();
						}
						return;
					}
				}
			}
			const session = await authApi.getMe();
			if (isNativeCapacitorPlatform() && session.user.role === "SUPER_ADMIN") {
				if (isNativeTokenAuthActive()) await nativeAuthSession.logout();
				else try {
					await authApi.logout();
				} catch {}
				clearSessionState();
				return;
			}
			setUser(session.user);
			setShop(session.shop);
			setSubscriptionState(session.subscriptionState ?? null);
			setModuleEntitlements(session.moduleEntitlements ?? null);
			setEmployeePermissions(session.employeePermissions ?? null);
			setEmployeeResponsibility(session.employeeResponsibility ?? null);
			if (typeof session.customerPortalEnabled === "boolean") setCustomerPortalEnabled(session.customerPortalEnabled);
			setSessionStatus("authenticated");
			applySessionLocaleOnHydrate(session.user, false);
		} catch (error) {
			if (error instanceof ApiClientError) {
				if (error.code === "SESSION_CHANGED") return;
				if (error.statusCode === 401) {
					if (isNativeTokenAuthActive()) await nativeAuthSession.clearAll();
					clearSessionState();
				} else if (error.statusCode === 403) {
					if (isNativeTokenAuthActive() && (error.code === "ACCOUNT_INACTIVE" || error.code === "CUSTOMER_ACCESS_SUSPENDED" || error.code === "PLATFORM_ADMIN_WEB_ONLY" || error.code === "NATIVE_AUTH_DISABLED")) {
						await nativeAuthSession.clearAll();
						clearSessionState();
						return;
					}
					setSessionStatus((prev) => prev === "authenticated" ? "authenticated" : "unauthenticated");
				} else if (error.statusCode === 0 || error.statusCode >= 500) setSessionStatus((prev) => prev === "authenticated" ? "authenticated" : "service_unavailable");
			} else setSessionStatus((prev) => prev === "authenticated" ? "authenticated" : "service_unavailable");
		} finally {
			setIsLoading(false);
		}
	}, [applySessionLocaleOnHydrate, clearSessionState]);
	(0, import_react.useEffect)(() => {
		refreshSession();
	}, [refreshSession]);
	(0, import_react.useEffect)(() => {
		if (!isNativeCapacitorPlatform() || typeof document === "undefined") return;
		const handleVisibilityChange = () => {
			if (document.visibilityState === "visible") refreshSession();
		};
		document.addEventListener("visibilitychange", handleVisibilityChange);
		return () => {
			document.removeEventListener("visibilitychange", handleVisibilityChange);
		};
	}, [refreshSession]);
	const login = (0, import_react.useCallback)(async (identifier, password) => {
		resetApiClientSessionState();
		if (isNativeTokenAuthActive()) {
			const nativeRes = await authApi.nativeLogin(identifier, password, "Android");
			if (!nativeRes.auth) throw new ApiClientError(500, "INVALID_RESPONSE", "Native authentication response did not include session credentials.");
			assertRoleAllowedOnCurrentPlatform(nativeRes.user.role);
			await nativeAuthSession.setTokens(nativeRes.auth);
			resetApiClientSessionState();
			const verifiedSession = await authApi.getMe();
			assertRoleAllowedOnCurrentPlatform(verifiedSession.user.role);
			hydrateSessionState(verifiedSession, true);
			return verifiedSession;
		}
		const loginRes = await authApi.login(identifier, password);
		if (isNativeCapacitorPlatform() && loginRes.user.role === "SUPER_ADMIN") {
			try {
				await authApi.logout();
			} catch {}
			clearSessionState();
			assertRoleAllowedOnCurrentPlatform(loginRes.user.role);
		}
		resetApiClientSessionState();
		try {
			const verifiedSession = await authApi.getMe();
			if (isNativeCapacitorPlatform() && verifiedSession.user.role === "SUPER_ADMIN") {
				try {
					await authApi.logout();
				} catch {}
				clearSessionState();
				assertRoleAllowedOnCurrentPlatform(verifiedSession.user.role);
			}
			hydrateSessionState(verifiedSession, true);
			return verifiedSession;
		} catch (verifyError) {
			if (verifyError instanceof ApiClientError && verifyError.statusCode === 401) {
				clearSessionState();
				throw new ApiClientError(401, "SESSION_COOKIE_BLOCKED", "Your credentials were verified, but your browser did not store or send the session cookie.");
			}
			throw verifyError;
		}
	}, [clearSessionState, hydrateSessionState]);
	const customerLogin = (0, import_react.useCallback)(async (shopCode, mobile, password) => {
		resetApiClientSessionState();
		if (isNativeTokenAuthActive()) {
			const nativeRes = await authApi.nativeCustomerLogin(shopCode, mobile, password, "Android");
			if (!nativeRes.auth) throw new ApiClientError(500, "INVALID_RESPONSE", "Native authentication response did not include session credentials.");
			await nativeAuthSession.setTokens(nativeRes.auth);
			resetApiClientSessionState();
			const verifiedSession = await authApi.getMe();
			hydrateSessionState({
				...verifiedSession,
				employeePermissions: null,
				employeeResponsibility: null
			}, true);
			return verifiedSession;
		}
		await authApi.customerLogin(shopCode, mobile, password);
		resetApiClientSessionState();
		try {
			const verifiedSession = await authApi.getMe();
			hydrateSessionState({
				...verifiedSession,
				employeePermissions: null,
				employeeResponsibility: null
			}, true);
			return verifiedSession;
		} catch (verifyError) {
			if (verifyError instanceof ApiClientError && verifyError.statusCode === 401) {
				clearSessionState();
				throw new ApiClientError(401, "SESSION_COOKIE_BLOCKED", "Your credentials were verified, but your browser did not store or send the session cookie.");
			}
			throw verifyError;
		}
	}, [clearSessionState, hydrateSessionState]);
	const setSession = (0, import_react.useCallback)((payload) => {
		resetApiClientSessionState();
		hydrateSessionState(payload, false);
	}, [hydrateSessionState]);
	const updatePreferredLocale = (0, import_react.useCallback)(async (locale) => {
		const normalized = await changeAppLanguage(locale);
		if (!user) return { synced: true };
		try {
			const updated = await authApi.updatePreferences(normalized);
			setUser(updated.user);
			return { synced: true };
		} catch {
			setUser((prev) => prev ? {
				...prev,
				preferredLocale: normalized
			} : prev);
			return { synced: false };
		}
	}, [user]);
	const logout = (0, import_react.useCallback)(async () => {
		resetApiClientSessionState();
		try {
			if (isNativeTokenAuthActive()) await nativeAuthSession.logout();
			else await authApi.logout();
		} finally {
			clearSessionState();
		}
	}, [clearSessionState]);
	const value = (0, import_react.useMemo)(() => ({
		user,
		shop,
		subscriptionState,
		moduleEntitlements,
		employeePermissions,
		employeeResponsibility,
		customerPortalEnabled,
		isLoading,
		isAuthenticated: Boolean(user),
		sessionStatus,
		login,
		customerLogin,
		refreshSession,
		setSession,
		updatePreferredLocale,
		logout
	}), [
		user,
		shop,
		subscriptionState,
		moduleEntitlements,
		employeePermissions,
		employeeResponsibility,
		customerPortalEnabled,
		isLoading,
		sessionStatus,
		login,
		customerLogin,
		refreshSession,
		setSession,
		updatePreferredLocale,
		logout
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthContext.Provider, {
		value,
		children
	});
}
// src/hooks/useAuth.ts
function useAuth() {
	const ctx = (0, import_react.useContext)(AuthContext);
	if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
	return ctx;
}
// node_modules/@capacitor/app/dist/esm/index.js
var App$1 = registerPlugin("App", { web: () => __vitePreload(() => import("./web-CpEeCzMP.js").then((m) => new m.AppWeb()), []) });
// node_modules/@capacitor/keyboard/dist/esm/definitions.js
var KeyboardStyle;
(function(KeyboardStyle) {
	/**
	* Dark keyboard.
	*
	* @since 1.0.0
	*/
	KeyboardStyle["Dark"] = "DARK";
	/**
	* Light keyboard.
	*
	* @since 1.0.0
	*/
	KeyboardStyle["Light"] = "LIGHT";
	/**
	* The keyboard style is based on the device appearance.
	* If the device is using Dark mode, the keyboard will be dark.
	* If the device is using Light mode, the keyboard will be light.
	*
	* @since 1.0.0
	*/
	KeyboardStyle["Default"] = "DEFAULT";
})(KeyboardStyle || (KeyboardStyle = {}));
var KeyboardResize;
(function(KeyboardResize) {
	/**
	* Only the `body` HTML element will be resized.
	* Relative units are not affected, because the viewport does not change.
	*
	* @since 1.0.0
	*/
	KeyboardResize["Body"] = "body";
	/**
	* Only the `ion-app` HTML element will be resized.
	* Use it only for Ionic Framework apps.
	*
	* @since 1.0.0
	*/
	KeyboardResize["Ionic"] = "ionic";
	/**
	* The whole native Web View will be resized when the keyboard shows/hides.
	* This affects the `vh` relative unit.
	*
	* @since 1.0.0
	*/
	KeyboardResize["Native"] = "native";
	/**
	* Neither the app nor the Web View are resized.
	*
	* @since 1.0.0
	*/
	KeyboardResize["None"] = "none";
})(KeyboardResize || (KeyboardResize = {}));
// node_modules/@capacitor/keyboard/dist/esm/index.js
var Keyboard = registerPlugin("Keyboard");
// node_modules/@capacitor/network/dist/esm/index.js
var Network = registerPlugin("Network", { web: () => __vitePreload(() => import("./web-BKxqz5lA.js").then((m) => new m.NetworkWeb()), []) });
// node_modules/@capacitor/splash-screen/dist/esm/index.js
var SplashScreen = registerPlugin("SplashScreen", { web: () => __vitePreload(() => import("./web-2zXEsB0A.js").then((m) => new m.SplashScreenWeb()), []) });
// node_modules/@capacitor/status-bar/dist/esm/definitions.js
var Style;
(function(Style) {
	/**
	* Light text for dark backgrounds.
	*
	* @since 1.0.0
	*/
	Style["Dark"] = "DARK";
	/**
	* Dark text for light backgrounds.
	*
	* @since 1.0.0
	*/
	Style["Light"] = "LIGHT";
	/**
	* The style is based on the device appearance.
	* If the device is using Dark mode, the statusbar text will be light.
	* If the device is using Light mode, the statusbar text will be dark.
	*
	* @since 1.0.0
	*/
	Style["Default"] = "DEFAULT";
})(Style || (Style = {}));
var Animation;
(function(Animation) {
	/**
	* No animation during show/hide.
	*
	* @since 1.0.0
	*/
	Animation["None"] = "NONE";
	/**
	* Slide animation during show/hide.
	* It doesn't work on iOS 15+.
	*
	* @deprecated Use Animation.Fade or Animation.None instead.
	*
	* @since 1.0.0
	*/
	Animation["Slide"] = "SLIDE";
	/**
	* Fade animation during show/hide.
	*
	* @since 1.0.0
	*/
	Animation["Fade"] = "FADE";
})(Animation || (Animation = {}));
// node_modules/@capacitor/status-bar/dist/esm/index.js
var StatusBar = registerPlugin("StatusBar");
// src/services/nativeOverlayStack.ts
var overlayStack = [];
function clearAllBackOverlays() {
	overlayStack.length = 0;
}
function dismissRegisteredBackOverlay() {
	const top = overlayStack.pop();
	if (!top) return false;
	try {
		top.close();
	} catch {}
	return true;
}
/**
* Fallback DOM check so existing modals, alert dialogs, and expanded popovers/menus
* dismiss cleanly on Android hardware back without modifying every modal component.
*/
function tryDismissDomOverlay() {
	if (typeof document === "undefined") return false;
	if (dismissRegisteredBackOverlay()) return true;
	const dialogs = document.querySelectorAll("[role=\"dialog\"][aria-modal=\"true\"], [role=\"alertdialog\"]");
	if (dialogs.length > 0) {
		const topDialog = dialogs[dialogs.length - 1];
		const escEvent = new KeyboardEvent("keydown", {
			key: "Escape",
			code: "Escape",
			bubbles: true,
			cancelable: true
		});
		topDialog.dispatchEvent(escEvent);
		document.dispatchEvent(escEvent);
		if (document.body.contains(topDialog)) {
			const closeBtn = topDialog.querySelector("button[aria-label*=\"close\" i], button[aria-label*=\"dismiss\" i], button[aria-label*=\"बंद\"], button[aria-label*=\"మూసివేయి\"], button[data-dialog-close]");
			if (closeBtn && !closeBtn.disabled) closeBtn.click();
		}
		return true;
	}
	const expanded = document.querySelector("[aria-expanded=\"true\"][aria-haspopup], [role=\"menu\"]");
	if (expanded) {
		const escEvent = new KeyboardEvent("keydown", {
			key: "Escape",
			code: "Escape",
			bubbles: true,
			cancelable: true
		});
		expanded.dispatchEvent(escEvent);
		document.dispatchEvent(escEvent);
		if (expanded.getAttribute("aria-expanded") === "true") expanded.click();
		return true;
	}
	return false;
}
// src/services/nativeLifecycleBridge.ts
var EXIT_DOUBLE_PRESS_WINDOW_MS = 2e3;
var STATUS_BAR_COLOR = "#193E52";
/**
* Deterministic Android hardware back button priority:
* 1. Dismiss open dialogs, menus, or overlays.
* 2. Navigate to previous authorized screen in history.
* 3. Return to the role-specific home screen.
* 4. Require a second press within 2 seconds before exiting from home/root.
*/
function resolveBackButtonAction(input) {
	if (input.hasOpenOverlay) return "DISMISS_OVERLAY";
	if (input.isAtHomeOrRoot) return input.shouldExitOnSecondPress ? "EXIT_APP" : "PROMPT_EXIT";
	if (input.canGoBackInHistory) return "GO_BACK";
	return "GO_HOME";
}
function createDoubleBackExitGuard(windowMs = EXIT_DOUBLE_PRESS_WINDOW_MS, now = () => Date.now()) {
	let lastPressAt = 0;
	return {
		registerHomeBackPress() {
			const current = now();
			if (lastPressAt > 0 && current - lastPressAt <= windowMs) {
				lastPressAt = 0;
				return true;
			}
			lastPressAt = current;
			return false;
		},
		reset() {
			lastPressAt = 0;
		}
	};
}
function getRoleHomePath(role) {
	switch (role) {
		case "SUPER_ADMIN": return "/admin";
		case "SHOP_OWNER": return "/shop";
		case "DELIVERY_EMPLOYEE": return "/employee";
		case "CUSTOMER": return "/customer";
		default: return "/login";
	}
}
function applyKeyboardInsetPx(heightPx) {
	if (typeof document === "undefined") return;
	const clamped = Math.max(0, Math.round(heightPx));
	document.documentElement.style.setProperty("--keyboard-inset-bottom", `${clamped}px`);
	document.body.classList.toggle("keyboard-open", clamped > 0);
}
function clearKeyboardInset() {
	applyKeyboardInsetPx(0);
}
var splashHidden = false;
async function hideNativeSplashSafely() {
	if (splashHidden || !isNativeCapacitorPlatform()) return;
	splashHidden = true;
	try {
		await SplashScreen.hide({ fadeOutDuration: 200 });
	} catch {}
}
async function configureNativeSystemBars() {
	if (!isNativeCapacitorPlatform()) return;
	try {
		await StatusBar.setOverlaysWebView({ overlay: false });
		await StatusBar.setStyle({ style: Style.Dark });
		await StatusBar.setBackgroundColor({ color: STATUS_BAR_COLOR });
	} catch {}
}
var connectivityListeners = /* @__PURE__ */ new Set();
var nativeNetworkHandle = null;
var nativeNetworkInitialized = false;
async function ensureSharedNetworkListener() {
	if (nativeNetworkInitialized || !isNativeCapacitorPlatform()) return;
	nativeNetworkInitialized = true;
	try {
		const initial = await Network.getStatus();
		for (const listener of connectivityListeners) listener(Boolean(initial.connected));
		nativeNetworkHandle = await Network.addListener("networkStatusChange", (status) => {
			for (const listener of connectivityListeners) listener(Boolean(status.connected));
		});
	} catch {
		nativeNetworkInitialized = false;
	}
}
/**
* Shared single-listener subscription for native @capacitor/network connectivity status.
* Safe no-op on Web/PWA where browser online/offline events remain authoritative.
*/
function subscribeNativeNetworkStatus(listener) {
	if (!isNativeCapacitorPlatform()) return () => {};
	connectivityListeners.add(listener);
	ensureSharedNetworkListener();
	return () => {
		connectivityListeners.delete(listener);
		if (connectivityListeners.size === 0 && nativeNetworkHandle) {
			const handle = nativeNetworkHandle;
			nativeNetworkHandle = null;
			nativeNetworkInitialized = false;
			handle.remove().catch(() => {});
		}
	};
}
var activeLifecycleCleanup = null;
/**
* Registers @capacitor/app and @capacitor/keyboard listeners exactly once on native Android.
* Re-initializing cleanly tears down any previous handles to prevent duplicate listeners.
*/
function mountNativeLifecycleListeners(handlers) {
	if (!isNativeCapacitorPlatform()) return () => {};
	if (activeLifecycleCleanup) {
		activeLifecycleCleanup();
		activeLifecycleCleanup = null;
	}
	let disposed = false;
	const handles = [];
	const register = async () => {
		try {
			const backHandle = await App$1.addListener("backButton", ({ canGoBack }) => {
				if (disposed) return;
				handlers.onBackButton({ canGoBack: Boolean(canGoBack) });
			});
			if (disposed) {
				backHandle.remove().catch(() => {});
				return;
			}
			handles.push(backHandle);
		} catch {}
		try {
			const stateHandle = await App$1.addListener("appStateChange", ({ isActive }) => {
				if (disposed) return;
				if (isActive) handlers.onAppForeground();
				else {
					clearKeyboardInset();
					handlers.onAppBackground?.();
				}
			});
			if (disposed) {
				stateHandle.remove().catch(() => {});
				return;
			}
			handles.push(stateHandle);
		} catch {}
		try {
			const showHandle = await Keyboard.addListener("keyboardWillShow", (info) => {
				if (disposed) return;
				applyKeyboardInsetPx(info.keyboardHeight ?? 0);
			});
			const didShowHandle = await Keyboard.addListener("keyboardDidShow", (info) => {
				if (disposed) return;
				applyKeyboardInsetPx(info.keyboardHeight ?? 0);
			});
			const hideHandle = await Keyboard.addListener("keyboardWillHide", () => {
				if (disposed) return;
				clearKeyboardInset();
			});
			const didHideHandle = await Keyboard.addListener("keyboardDidHide", () => {
				if (disposed) return;
				clearKeyboardInset();
			});
			for (const h of [
				showHandle,
				didShowHandle,
				hideHandle,
				didHideHandle
			]) if (disposed) h.remove().catch(() => {});
			else handles.push(h);
		} catch {}
	};
	register();
	const cleanup = () => {
		if (disposed) return;
		disposed = true;
		clearKeyboardInset();
		while (handles.length > 0) {
			const h = handles.pop();
			if (h) h.remove().catch(() => {});
		}
		if (activeLifecycleCleanup === cleanup) activeLifecycleCleanup = null;
	};
	activeLifecycleCleanup = cleanup;
	return cleanup;
}
async function exitNativeApp() {
	if (!isNativeCapacitorPlatform()) return;
	try {
		await App$1.exitApp();
	} catch {}
}
function dismissActiveOverlayForBack() {
	return tryDismissDomOverlay();
}
// src/hooks/useOnlineStatus.ts
var RECONNECTED_BANNER_DURATION_MS = 3500;
function useOnlineStatus() {
	const [isOnline, setIsOnline] = (0, import_react.useState)(() => typeof navigator === "undefined" ? true : navigator.onLine);
	const [justReconnected, setJustReconnected] = (0, import_react.useState)(false);
	const wasOfflineRef = (0, import_react.useRef)(typeof navigator === "undefined" ? false : !navigator.onLine);
	const isOnlineRef = (0, import_react.useRef)(typeof navigator === "undefined" ? true : navigator.onLine);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		let reconnectTimer;
		const handleOffline = () => {
			if (!isOnlineRef.current && wasOfflineRef.current) return;
			if (reconnectTimer) {
				clearTimeout(reconnectTimer);
				reconnectTimer = void 0;
			}
			isOnlineRef.current = false;
			wasOfflineRef.current = true;
			setJustReconnected(false);
			setIsOnline(false);
		};
		const handleOnline = () => {
			isOnlineRef.current = true;
			setIsOnline(true);
			if (wasOfflineRef.current) {
				wasOfflineRef.current = false;
				setJustReconnected(true);
				if (reconnectTimer) clearTimeout(reconnectTimer);
				reconnectTimer = setTimeout(() => {
					setJustReconnected(false);
				}, RECONNECTED_BANNER_DURATION_MS);
			}
		};
		const unsubscribeNative = subscribeNativeNetworkStatus((connected) => {
			if (connected) handleOnline();
			else handleOffline();
		});
		window.addEventListener("offline", handleOffline);
		window.addEventListener("online", handleOnline);
		return () => {
			unsubscribeNative();
			window.removeEventListener("offline", handleOffline);
			window.removeEventListener("online", handleOnline);
			if (reconnectTimer) clearTimeout(reconnectTimer);
		};
	}, []);
	return {
		isOnline,
		justReconnected
	};
}
// src/services/nativeNavigationSafety.ts
var APPROVED_EXTERNAL_PROTOCOLS = /* @__PURE__ */ new Set([
	"https:",
	"tel:",
	"mailto:"
]);
/**
* Validates external navigation URLs before leaving the DailyDoodh app.
* Permits only HTTPS, telephone, and mailto links; strictly blocks javascript:,
* data:, file:, intent:, cleartext http:, and embedded credentials.
*/
function validateExternalNavigationUrl(rawUrl) {
	if (typeof rawUrl !== "string") return {
		allowed: false,
		normalizedUrl: null,
		protocol: null,
		reason: "EMPTY_URL"
	};
	const trimmed = rawUrl.trim();
	if (!trimmed) return {
		allowed: false,
		normalizedUrl: null,
		protocol: null,
		reason: "EMPTY_URL"
	};
	if (trimmed.startsWith("//")) return {
		allowed: false,
		normalizedUrl: null,
		protocol: null,
		reason: "PROTOCOL_RELATIVE_BLOCKED"
	};
	let parsed;
	try {
		parsed = new URL(trimmed);
	} catch {
		return {
			allowed: false,
			normalizedUrl: null,
			protocol: null,
			reason: "INVALID_URL"
		};
	}
	const protocol = parsed.protocol.toLowerCase();
	if (!APPROVED_EXTERNAL_PROTOCOLS.has(protocol)) return {
		allowed: false,
		normalizedUrl: null,
		protocol,
		reason: "DISALLOWED_PROTOCOL"
	};
	if (protocol === "https:" && (parsed.username || parsed.password)) return {
		allowed: false,
		normalizedUrl: null,
		protocol,
		reason: "EMBEDDED_CREDENTIALS_BLOCKED"
	};
	if (protocol === "tel:" && !/^\+?[\d\s\-().]{3,24}$/.test(parsed.pathname)) return {
		allowed: false,
		normalizedUrl: null,
		protocol,
		reason: "INVALID_TEL_NUMBER"
	};
	return {
		allowed: true,
		normalizedUrl: parsed.href,
		protocol
	};
}
/**
* Keeps the authenticated WebView strictly on its own origin.
*/
function isSameAppOrigin(targetUrl, appOrigin) {
	try {
		const target = new URL(targetUrl, appOrigin);
		const app = new URL(appOrigin);
		return target.origin === app.origin;
	} catch {
		return false;
	}
}
/**
* Opens an approved external URL safely outside the authenticated WebView.
*/
function openSafeExternalUrl(rawUrl) {
	const result = validateExternalNavigationUrl(rawUrl);
	if (!result.allowed || !result.normalizedUrl || typeof window === "undefined") return false;
	const anchor = document.createElement("a");
	anchor.href = result.normalizedUrl;
	if (result.protocol === "https:") {
		anchor.target = "_blank";
		anchor.rel = "noopener noreferrer external";
	}
	anchor.style.display = "none";
	document.body.appendChild(anchor);
	anchor.click();
	document.body.removeChild(anchor);
	return true;
}
// node_modules/@capacitor/synapse/dist/synapse.mjs
function s(t) {
	t.CapacitorUtils.Synapse = new Proxy({}, { get(e, n) {
		return new Proxy({}, { get(w, o) {
			return (c, p, r) => {
				const i = t.Capacitor.Plugins[n];
				if (i === void 0) {
					r(/* @__PURE__ */ new Error(`Capacitor plugin ${n} not found`));
					return;
				}
				if (typeof i[o] != "function") {
					r(/* @__PURE__ */ new Error(`Method ${o} not found in Capacitor plugin ${n}`));
					return;
				}
				(async () => {
					try {
						p(await i[o](c));
					} catch (a) {
						r(a);
					}
				})();
			};
		} });
	} });
}
function u(t) {
	t.CapacitorUtils.Synapse = new Proxy({}, { get(e, n) {
		return t.cordova.plugins[n];
	} });
}
function f(t = !1) {
	typeof window > "u" || (window.CapacitorUtils = window.CapacitorUtils || {}, window.Capacitor !== void 0 && !t ? s(window) : window.cordova !== void 0 && u(window));
}
// node_modules/@capacitor/filesystem/dist/esm/definitions.js
var Directory;
(function(Directory) {
	/**
	* The Documents directory.
	* On iOS it's the app's documents directory.
	* Use this directory to store user-generated content.
	* On Android it's the Public Documents folder, so it's accessible from other apps.
	* It's not accessible on Android 10 unless the app enables legacy External Storage
	* by adding `android:requestLegacyExternalStorage="true"` in the `application` tag
	* in the `AndroidManifest.xml`.
	* On Android 11 or newer the app can only access the files/folders the app created.
	*
	* @since 1.0.0
	*/
	Directory["Documents"] = "DOCUMENTS";
	/**
	* The Data directory.
	* On iOS it will use the Documents directory.
	* On Android it's the directory holding application files.
	* Files will be deleted when the application is uninstalled.
	*
	* @since 1.0.0
	*/
	Directory["Data"] = "DATA";
	/**
	* The Library directory.
	* On iOS it will use the Library directory.
	* On Android it's the directory holding application files.
	* Files will be deleted when the application is uninstalled.
	*
	* @since 1.1.0
	*/
	Directory["Library"] = "LIBRARY";
	/**
	* The Cache directory.
	* Can be deleted in cases of low memory, so use this directory to write app-specific files.
	* that your app can re-create easily.
	*
	* @since 1.0.0
	*/
	Directory["Cache"] = "CACHE";
	/**
	* The external directory.
	* On iOS it will use the Documents directory.
	* On Android it's the directory on the primary shared/external
	* storage device where the application can place persistent files it owns.
	* These files are internal to the applications, and not typically visible
	* to the user as media.
	* Files will be deleted when the application is uninstalled.
	*
	* @since 1.0.0
	*/
	Directory["External"] = "EXTERNAL";
	/**
	* The external storage directory.
	* On iOS it will use the Documents directory.
	* On Android it's the primary shared/external storage directory.
	* It's not accessible on Android 10 unless the app enables legacy External Storage
	* by adding `android:requestLegacyExternalStorage="true"` in the `application` tag
	* in the `AndroidManifest.xml`.
	* It's not accessible on Android 11 or newer.
	*
	* @since 1.0.0
	*/
	Directory["ExternalStorage"] = "EXTERNAL_STORAGE";
	/**
	* The external cache directory.
	* On iOS it will use the Documents directory.
	* On Android it's the primary shared/external cache.
	*
	* @since 7.1.0
	*/
	Directory["ExternalCache"] = "EXTERNAL_CACHE";
	/**
	* The Library directory without cloud backup. Used in iOS.
	* On Android it's the directory holding application files.
	*
	* @since 7.1.0
	*/
	Directory["LibraryNoCloud"] = "LIBRARY_NO_CLOUD";
	/**
	* A temporary directory for iOS.
	* On Android it's the directory holding the application cache.
	*
	* @since 7.1.0
	*/
	Directory["Temporary"] = "TEMPORARY";
})(Directory || (Directory = {}));
var Encoding;
(function(Encoding) {
	/**
	* Eight-bit UCS Transformation Format
	*
	* @since 1.0.0
	*/
	Encoding["UTF8"] = "utf8";
	/**
	* Seven-bit ASCII, a.k.a. ISO646-US, a.k.a. the Basic Latin block of the
	* Unicode character set
	* This encoding is only supported on Android.
	*
	* @since 1.0.0
	*/
	Encoding["ASCII"] = "ascii";
	/**
	* Sixteen-bit UCS Transformation Format, byte order identified by an
	* optional byte-order mark
	* This encoding is only supported on Android.
	*
	* @since 1.0.0
	*/
	Encoding["UTF16"] = "utf16";
})(Encoding || (Encoding = {}));
// node_modules/@capacitor/filesystem/dist/esm/index.js
var Filesystem = registerPlugin("Filesystem", { web: () => __vitePreload(() => import("./web-Clc2lJcE.js").then((m) => new m.FilesystemWeb()), []) });
f();
// node_modules/@capacitor/share/dist/esm/index.js
var Share = registerPlugin("Share", { web: () => __vitePreload(() => import("./web-D4_w1bMP.js").then((m) => new m.ShareWeb()), []) });
// src/services/nativeDocumentService.ts
var TEMP_DOCS_SUBDIR = "dailydoodh-docs";
var TEMP_FILE_TTL_MS = 18e5;
var DOCUMENT_RULES = {
	pdf: {
		extension: ".pdf",
		mimeTypes: ["application/pdf"],
		maxBytes: 20971520,
		label: "PDF document"
	},
	zip: {
		extension: ".zip",
		mimeTypes: ["application/zip", "application/x-zip-compressed"],
		maxBytes: 52428800,
		label: "ZIP archive"
	},
	csv: {
		extension: ".csv",
		mimeTypes: [
			"text/csv",
			"application/csv",
			"text/plain"
		],
		maxBytes: 15728640,
		label: "CSV report"
	},
	png: {
		extension: ".png",
		mimeTypes: ["image/png"],
		maxBytes: 5242880,
		label: "PNG image"
	}
};
/** Active leases prevent cleanup from deleting files currently open in share/view sheets. */
var activeTempDocLeases = /* @__PURE__ */ new Map();
function extractFilenameFromContentDisposition(disposition) {
	if (!disposition) return "";
	const matchStar = disposition.match(/filename\*\s*=\s*UTF-8''([^;\r\n]+)/i);
	if (matchStar?.[1]) try {
		return decodeURIComponent(matchStar[1].trim());
	} catch {
		return matchStar[1].trim();
	}
	return disposition.match(/filename\s*=\s*"?([^";\r\n]+)"?/i)?.[1]?.trim() ?? "";
}
/**
* Sanitizes untrusted server/response filenames to prevent path traversal,
* null bytes, hidden dotfiles, unsafe characters, or wrong extensions.
*/
function sanitizeDocumentFilename(rawName, fallbackFilename, kind) {
	const { extension } = DOCUMENT_RULES[kind];
	const cleanCandidate = (value) => {
		if (!value || typeof value !== "string") return "";
		const withoutCtl = value.replace(/[\x00-\x1f\x7f]/g, "").trim();
		if (!withoutCtl) return "";
		return (withoutCtl.split(/[\\/]+/).pop() ?? "").replace(/\.\.+/g, ".").replace(/[^A-Za-z0-9._-]/g, "-").replace(/-{2,}/g, "-").replace(/^[._-]+/, "").replace(/[._-]+$/, "");
	};
	let base = cleanCandidate(rawName);
	if (!base) base = cleanCandidate(fallbackFilename) || `DailyDoodh-Document${extension}`;
	const lowerExt = extension.toLowerCase();
	if (base.toLowerCase().endsWith(lowerExt)) base = base.slice(0, -lowerExt.length);
	base = base.replace(/[._-]+$/, "");
	if (!base) base = "DailyDoodh-Document";
	const maxBaseLen = Math.max(16, 120 - lowerExt.length);
	return `${base.slice(0, maxBaseLen)}${lowerExt}`;
}
function validateDocumentContentType(contentType, kind) {
	if (!contentType) return false;
	const normalized = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
	if (!normalized) return false;
	return DOCUMENT_RULES[kind].mimeTypes.includes(normalized);
}
function validateDocumentSize(sizeBytes, kind) {
	const rule = DOCUMENT_RULES[kind];
	if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) return {
		valid: false,
		reason: "EMPTY_FILE",
		message: `The server returned an empty ${rule.label}.`
	};
	if (sizeBytes > rule.maxBytes) return {
		valid: false,
		reason: "FILE_TOO_LARGE",
		message: `This ${rule.label} exceeds the maximum allowed size (${Math.round(rule.maxBytes / 1048576)} MB).`,
		maxBytes: rule.maxBytes
	};
	return { valid: true };
}
function validateDocumentResponse(params) {
	if (!validateDocumentContentType(params.contentType, params.kind)) return {
		valid: false,
		reason: "INVALID_CONTENT_TYPE",
		message: `Server did not return a valid ${DOCUMENT_RULES[params.kind].label}.`
	};
	if (params.contentLengthHeader) {
		const declared = Number(params.contentLengthHeader);
		if (Number.isFinite(declared) && declared > DOCUMENT_RULES[params.kind].maxBytes) return validateDocumentSize(declared, params.kind);
	}
	return validateDocumentSize(params.sizeBytes, params.kind);
}
function getDocumentMimeType(kind) {
	return DOCUMENT_RULES[kind].mimeTypes[0] ?? "application/octet-stream";
}
/**
* Parses timestamp prefix from temp filename: `<epochMs>-<safeName>`.
*/
function parseTempFileTimestamp(name) {
	const match = /^(\d{13})-/.exec(name);
	if (!match?.[1]) return null;
	const ts = Number(match[1]);
	return Number.isFinite(ts) ? ts : null;
}
function isTempFileExpired(name, nowMs = Date.now(), ttlMs = TEMP_FILE_TTL_MS) {
	const ts = parseTempFileTimestamp(name);
	if (ts === null) return false;
	return nowMs - ts > ttlMs;
}
function acquireTempDocLease(path) {
	const current = activeTempDocLeases.get(path) ?? 0;
	activeTempDocLeases.set(path, current + 1);
	let released = false;
	return () => {
		if (released) return;
		released = true;
		const count = (activeTempDocLeases.get(path) ?? 1) - 1;
		if (count <= 0) activeTempDocLeases.delete(path);
		else activeTempDocLeases.set(path, count);
	};
}
function isTempDocLeased(path) {
	return (activeTempDocLeases.get(path) ?? 0) > 0;
}
/**
* Chunked base64 encoder to avoid stack overflows on large PDF/ZIP blobs.
*/
async function blobToBase64Chunked(blob) {
	const buffer = await blob.arrayBuffer();
	const bytes = new Uint8Array(buffer);
	const chunkSize = 32768;
	const chunks = [];
	for (let i = 0; i < bytes.length; i += chunkSize) {
		const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
		chunks.push(String.fromCharCode(...slice));
	}
	return btoa(chunks.join(""));
}
/**
* Triggers a standard Web/PWA browser blob download (unchanged behavior).
*/
function triggerBrowserBlobDownload(blob, filename, kind) {
	const safeName = sanitizeDocumentFilename(filename, filename, kind);
	const objectUrl = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = objectUrl;
	link.download = safeName;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1e3);
}
/**
* Removes expired temporary documents in app-private Cache storage without
* touching any file held by an active share or view lease.
*/
async function cleanupExpiredTempDocuments(nowMs = Date.now(), ttlMs = TEMP_FILE_TTL_MS) {
	if (!isNativeCapacitorPlatform()) return {
		deletedCount: 0,
		skippedActiveCount: 0
	};
	let deletedCount = 0;
	let skippedActiveCount = 0;
	try {
		const listing = await Filesystem.readdir({
			directory: Directory.Cache,
			path: TEMP_DOCS_SUBDIR
		});
		for (const entry of listing.files) {
			const name = typeof entry === "string" ? entry : entry.name;
			if (!name) continue;
			const relPath = `${TEMP_DOCS_SUBDIR}/${name}`;
			if (!isTempFileExpired(name, nowMs, ttlMs)) continue;
			if (isTempDocLeased(relPath)) {
				skippedActiveCount += 1;
				continue;
			}
			try {
				await Filesystem.deleteFile({
					directory: Directory.Cache,
					path: relPath
				});
				deletedCount += 1;
			} catch {}
		}
	} catch {}
	return {
		deletedCount,
		skippedActiveCount
	};
}
/**
* Writes an authenticated document blob into app-private temporary Cache storage
* and returns a secure FileProvider URI suitable for Android sharing/viewing.
*/
async function writeTempDocumentOnNative(blob, filename, kind) {
	const sizeCheck = validateDocumentSize(blob.size, kind);
	if (!sizeCheck.valid) throw new Error(sizeCheck.message ?? "Document validation failed.");
	const safeName = sanitizeDocumentFilename(filename, filename, kind);
	const relPath = `${TEMP_DOCS_SUBDIR}/${`${Date.now()}-${safeName}`}`;
	cleanupExpiredTempDocuments();
	const base64Data = await blobToBase64Chunked(blob);
	await Filesystem.writeFile({
		directory: Directory.Cache,
		path: relPath,
		data: base64Data,
		recursive: true
	});
	const { uri } = await Filesystem.getUri({
		directory: Directory.Cache,
		path: relPath
	});
	const release = acquireTempDocLease(relPath);
	return {
		path: relPath,
		uri,
		filename: safeName,
		sizeBytes: blob.size,
		release
	};
}
function isUserCancelError(err) {
	if (!(err instanceof Error)) return false;
	const msg = `${err.name} ${err.message}`.toLowerCase();
	return err.name === "AbortError" || msg.includes("cancel") || msg.includes("dismissed");
}
/**
* Shares an authenticated document via Android FileProvider content URI
* (never exposing raw private paths or auth tokens). Falls back to Web Share API
* or browser download on Web/PWA.
*/
async function shareAuthenticatedDocument(params) {
	const safeName = sanitizeDocumentFilename(params.filename, params.filename, params.kind);
	const sizeCheck = validateDocumentSize(params.blob.size, params.kind);
	if (!sizeCheck.valid) return {
		status: "failed",
		reason: sizeCheck.message ?? "Invalid document size."
	};
	if (isNativeCapacitorPlatform()) {
		let tempHandle = null;
		try {
			if (!(await Share.canShare()).value) return {
				status: "unsupported",
				reason: "Sharing is not available on this device."
			};
			tempHandle = await writeTempDocumentOnNative(params.blob, safeName, params.kind);
			await Share.share({
				title: params.title,
				text: params.text?.trim() || void 0,
				files: [tempHandle.uri],
				dialogTitle: params.title
			});
			return { status: "shared" };
		} catch (err) {
			if (isUserCancelError(err)) return { status: "cancelled" };
			return {
				status: "failed",
				reason: err instanceof Error ? err.message : "Unable to open the share sheet on this device."
			};
		} finally {
			if (tempHandle) {
				const releaseFn = tempHandle.release;
				setTimeout(() => releaseFn(), 6e4);
			}
		}
	}
	try {
		const file = new File([params.blob], safeName, { type: getDocumentMimeType(params.kind) });
		if (typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
			await navigator.share({
				files: [file],
				title: params.title,
				text: params.text?.trim() || void 0
			});
			return { status: "shared" };
		}
		return {
			status: "unsupported",
			reason: "Direct file sharing is not supported in this browser."
		};
	} catch (err) {
		if (isUserCancelError(err)) return { status: "cancelled" };
		return {
			status: "failed",
			reason: err instanceof Error ? err.message : "Unable to share this document."
		};
	}
}
/**
* Saves an authenticated document to app-scoped Documents/DailyDoodh on Android
* (no broad storage permission required), falling back to the share sheet if needed.
* Preserves standard browser <a download> on Web/PWA.
*/
async function saveAuthenticatedDocument(params) {
	const safeName = sanitizeDocumentFilename(params.filename, params.filename, params.kind);
	const sizeCheck = validateDocumentSize(params.blob.size, params.kind);
	if (!sizeCheck.valid) return {
		status: "failed",
		reason: sizeCheck.message ?? "Invalid document size."
	};
	if (!isNativeCapacitorPlatform()) {
		triggerBrowserBlobDownload(params.blob, safeName, params.kind);
		return {
			status: "saved",
			filename: safeName,
			locationLabel: safeName
		};
	}
	try {
		const base64Data = await blobToBase64Chunked(params.blob);
		const targetPath = `DailyDoodh/${safeName}`;
		await Filesystem.writeFile({
			directory: Directory.Documents,
			path: targetPath,
			data: base64Data,
			recursive: true
		});
		return {
			status: "saved",
			filename: safeName,
			locationLabel: `Documents/${targetPath}`
		};
	} catch {
		const shareRes = await shareAuthenticatedDocument({
			blob: params.blob,
			filename: safeName,
			kind: params.kind,
			title: params.title ?? safeName
		});
		if (shareRes.status === "shared") return {
			status: "fallback_shared",
			filename: safeName
		};
		if (shareRes.status === "cancelled") return {
			status: "failed",
			reason: "CANCELLED"
		};
		return {
			status: "failed",
			reason: shareRes.reason
		};
	}
}
// src/components/NativeAndroidRuntime.tsx
var MAX_SPLASH_HOLD_MS = 5e3;
var FOREGROUND_REVALIDATE_COOLDOWN_MS = 5e3;
/**
* Coordinates Android-only native UX inside React Router & AuthContext:
* - Status bar chrome & smooth splash dismissal (with 5s anti-hang failsafe).
* - Hardware back priority (overlays -> history -> role home -> double-press exit).
* - Stale-history clearing on logout.
* - Foreground session revalidation & reconnect read-only query refresh (never retrying mutations).
* - External link confinement outside the authenticated WebView.
* Renders nothing on Web/PWA.
*/
function NativeAndroidRuntime() {
	const { t } = useTranslation("pwa");
	const { user, isLoading, sessionStatus, refreshSession } = useAuth();
	const { isOnline, justReconnected } = useOnlineStatus();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const location = useLocation();
	const [showExitHint, setShowExitHint] = (0, import_react.useState)(false);
	const isNative = isNativeCapacitorPlatform();
	const userRef = (0, import_react.useRef)(user);
	const pathRef = (0, import_react.useRef)(location.pathname);
	const sessionStatusRef = (0, import_react.useRef)(sessionStatus);
	const prevAuthRef = (0, import_react.useRef)(Boolean(user));
	const lastForegroundCheckRef = (0, import_react.useRef)(0);
	const exitGuardRef = (0, import_react.useRef)(createDoubleBackExitGuard(EXIT_DOUBLE_PRESS_WINDOW_MS));
	const exitToastTimerRef = (0, import_react.useRef)(void 0);
	(0, import_react.useEffect)(() => {
		userRef.current = user;
	}, [user]);
	(0, import_react.useEffect)(() => {
		pathRef.current = location.pathname;
	}, [location.pathname]);
	(0, import_react.useEffect)(() => {
		sessionStatusRef.current = sessionStatus;
	}, [sessionStatus]);
	(0, import_react.useEffect)(() => {
		if (!isNative) return;
		configureNativeSystemBars();
		cleanupExpiredTempDocuments();
		const fallbackTimer = setTimeout(() => {
			hideNativeSplashSafely();
		}, MAX_SPLASH_HOLD_MS);
		return () => clearTimeout(fallbackTimer);
	}, [isNative]);
	(0, import_react.useEffect)(() => {
		if (!isNative || isLoading) return;
		hideNativeSplashSafely();
	}, [isNative, isLoading]);
	(0, import_react.useEffect)(() => {
		const isAuthed = Boolean(user);
		if (prevAuthRef.current && !isAuthed) {
			clearAllBackOverlays();
			exitGuardRef.current.reset();
			if (location.pathname !== "/login") navigate("/login", { replace: true });
			if (typeof window !== "undefined") try {
				window.history.replaceState({ idx: 0 }, "", "/login");
			} catch {}
		}
		prevAuthRef.current = isAuthed;
	}, [
		user,
		location.pathname,
		navigate
	]);
	(0, import_react.useEffect)(() => {
		if (!isNative) return;
		const cleanup = mountNativeLifecycleListeners({
			onBackButton({ canGoBack }) {
				if (dismissActiveOverlayForBack()) {
					exitGuardRef.current.reset();
					setShowExitHint(false);
					return;
				}
				const currentUser = userRef.current;
				const currentPath = pathRef.current;
				const homePath = currentUser ? currentUser.mustChangePassword ? "/change-password" : getRoleHomePath(currentUser.role) : "/login";
				const isAtHomeOrRoot = currentPath === homePath;
				const historyIdx = typeof window !== "undefined" && typeof window.history.state?.idx === "number" ? window.history.state.idx : 0;
				switch (resolveBackButtonAction({
					hasOpenOverlay: false,
					isAtHomeOrRoot,
					canGoBackInHistory: Boolean(currentUser) && !currentUser?.mustChangePassword && (canGoBack || historyIdx > 0) && historyIdx > 0,
					shouldExitOnSecondPress: isAtHomeOrRoot ? exitGuardRef.current.registerHomeBackPress() : false
				})) {
					case "GO_BACK":
						exitGuardRef.current.reset();
						setShowExitHint(false);
						navigate(-1);
						return;
					case "GO_HOME":
						exitGuardRef.current.reset();
						setShowExitHint(false);
						navigate(homePath, { replace: true });
						return;
					case "PROMPT_EXIT":
						setShowExitHint(true);
						if (exitToastTimerRef.current) clearTimeout(exitToastTimerRef.current);
						exitToastTimerRef.current = setTimeout(() => {
							setShowExitHint(false);
						}, EXIT_DOUBLE_PRESS_WINDOW_MS);
						return;
					case "EXIT_APP":
						setShowExitHint(false);
						exitNativeApp();
						return;
					case "DISMISS_OVERLAY": return;
				}
			},
			onAppForeground() {
				const now = Date.now();
				if (now - lastForegroundCheckRef.current < FOREGROUND_REVALIDATE_COOLDOWN_MS) return;
				lastForegroundCheckRef.current = now;
				cleanupExpiredTempDocuments();
				if (userRef.current || sessionStatusRef.current === "service_unavailable") refreshSession();
			}
		});
		return () => {
			cleanup();
			if (exitToastTimerRef.current) clearTimeout(exitToastTimerRef.current);
		};
	}, [
		isNative,
		navigate,
		refreshSession
	]);
	(0, import_react.useEffect)(() => {
		if (!isOnline || !justReconnected) return;
		if (sessionStatusRef.current === "service_unavailable") refreshSession();
		if (userRef.current) queryClient.refetchQueries({
			type: "active",
			predicate: (query) => query.state.fetchStatus === "idle"
		});
	}, [
		isOnline,
		justReconnected,
		queryClient,
		refreshSession
	]);
	(0, import_react.useEffect)(() => {
		if (!isNative || typeof document === "undefined") return;
		const handleClick = (event) => {
			if (event.defaultPrevented) return;
			const anchor = event.target?.closest?.("a[href]");
			if (!anchor) return;
			const rawHref = anchor.getAttribute("href");
			if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("/")) return;
			if (isSameAppOrigin(rawHref, window.location.origin)) return;
			event.preventDefault();
			openSafeExternalUrl(rawHref);
		};
		document.addEventListener("click", handleClick, true);
		return () => document.removeEventListener("click", handleClick, true);
	}, [isNative]);
	if (!isNative || !showExitHint) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "status",
		"aria-live": "polite",
		className: "fixed bottom-20 left-1/2 -translate-x-1/2 z-50 pb-safe pointer-events-none px-4 w-full max-w-xs flex justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "rounded-xl bg-[#193E52] px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg",
			children: t("native.pressBackAgainToExit", { defaultValue: "Press back again to exit" })
		})
	});
}
// src/app/AppProviders.tsx
var NON_RETRYABLE_STATUS_CODES = /* @__PURE__ */ new Set([
	400,
	401,
	403,
	404,
	409,
	422,
	429,
	502,
	503,
	504
]);
var queryClient = new QueryClient({ defaultOptions: { queries: {
	retry: (failureCount, error) => {
		if (error instanceof ApiClientError && NON_RETRYABLE_STATUS_CODES.has(error.statusCode)) return false;
		return failureCount < 1;
	},
	staleTime: 25e3,
	refetchOnWindowFocus: false
} } });
function AppProviders({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QueryClientProvider, {
		client: queryClient,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrowserRouter, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AuthProvider, { children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeAndroidRuntime, {})] }) })
	});
}
// src/components/DailyDoodhLogo.tsx
var FULL_SIZE_PX = {
	xs: 44,
	sm: 64,
	md: 88,
	lg: 116,
	xl: 140
};
var COMPACT_ICON_SIZE_PX = {
	xs: 20,
	sm: 32,
	md: 38,
	lg: 44,
	xl: 52
};
var FULL_LOGO_SRC = "/assets/brand/dailydoodh-logo-full.png";
var COMPACT_ICON_SRC = "/assets/brand/dailydoodh-icon.png";
function DailyDoodhLogo({ variant = "compact", size = "md", showTagline = false, tone = "auto", alt, className = "" }) {
	const [imgFailed, setImgFailed] = (0, import_react.useState)(false);
	const isDarkSurface = tone === "dark";
	const resolvedIconPx = typeof size === "number" ? size : variant === "full" ? FULL_SIZE_PX[size] : COMPACT_ICON_SIZE_PX[size];
	const resolvedAlt = alt ?? (variant === "full" || showTagline ? "DailyDoodh — Fresh Milk to Your Doorstep" : "DailyDoodh");
	const badgeSurfaceClass = isDarkSurface ? "bg-[#F8F1E3] border border-[#70B8D9]/40 shadow-xs" : "bg-[#F8F1E3]/85 border border-[#193E52]/15";
	if (variant === "full") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `inline-flex flex-col items-center justify-center shrink-0 ${className}`,
		children: !imgFailed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: FULL_LOGO_SRC,
			alt: resolvedAlt,
			width: resolvedIconPx,
			height: resolvedIconPx,
			onError: () => setImgFailed(true),
			style: {
				width: resolvedIconPx,
				height: resolvedIconPx
			},
			className: `aspect-square object-contain rounded-full select-none ${isDarkSurface ? "ring-2 ring-[#F8F1E3]/70 shadow-sm" : "drop-shadow-xs"}`
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			role: "img",
			"aria-label": resolvedAlt,
			style: {
				width: resolvedIconPx,
				height: resolvedIconPx
			},
			className: "flex flex-col items-center justify-center rounded-full border-2 border-[#193E52] bg-[#F8F1E3] text-center p-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-sm font-bold tracking-tight text-[#193E52]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[#347EAA]",
					children: "daily"
				}), "doodh"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[9px] font-medium text-[#193E52]",
				children: "Fresh Milk to Your Doorstep"
			})]
		})
	});
	if (variant === "icon") {
		const paddingPx = Math.max(2, Math.round(resolvedIconPx * .1));
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			style: {
				width: resolvedIconPx,
				height: resolvedIconPx,
				padding: paddingPx
			},
			className: `inline-flex items-center justify-center rounded-xl shrink-0 aspect-square ${badgeSurfaceClass} ${className}`,
			children: !imgFailed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: COMPACT_ICON_SRC,
				alt: resolvedAlt,
				width: resolvedIconPx - paddingPx * 2,
				height: resolvedIconPx - paddingPx * 2,
				onError: () => setImgFailed(true),
				className: "h-full w-full aspect-square object-contain select-none"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				role: "img",
				"aria-label": resolvedAlt,
				className: "text-xs font-bold text-[#193E52] tracking-tight",
				children: "DD"
			})
		});
	}
	const textSizeClass = resolvedIconPx <= 24 ? "text-xs" : resolvedIconPx <= 34 ? "text-base" : "text-lg";
	const paddingPx = Math.max(3, Math.round(resolvedIconPx * .1));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `inline-flex items-center gap-2.5 min-w-0 ${className}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			style: {
				width: resolvedIconPx,
				height: resolvedIconPx,
				padding: paddingPx
			},
			className: `inline-flex items-center justify-center rounded-xl shrink-0 aspect-square ${badgeSurfaceClass}`,
			children: !imgFailed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: COMPACT_ICON_SRC,
				alt: "",
				"aria-hidden": "true",
				width: resolvedIconPx - paddingPx * 2,
				height: resolvedIconPx - paddingPx * 2,
				onError: () => setImgFailed(true),
				className: "h-full w-full aspect-square object-contain select-none"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				className: "text-xs font-bold text-[#193E52] tracking-tight",
				children: "DD"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0 leading-tight",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: `block font-bold tracking-tight whitespace-nowrap ${textSizeClass} ${isDarkSurface ? "text-[#F8F1E3]" : "text-[#193E52]"}`,
				"aria-label": resolvedAlt,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: isDarkSurface ? "text-[#70B8D9]" : "text-[#347EAA]",
					children: "daily"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "doodh" })]
			}), showTagline && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: `block text-[11px] font-medium truncate ${isDarkSurface ? "text-[#70B8D9]" : "text-slate-500"}`,
				children: "Fresh Milk to Your Doorstep"
			})]
		})]
	});
}
// src/utils/lazyChunkRecovery.ts
var CHUNK_RELOAD_STORAGE_KEY = "dd_chunk_reload_at";
var DEFAULT_CHUNK_RELOAD_COOLDOWN_MS = 15e3;
var CHUNK_ERROR_MESSAGE_RE = /failed to fetch dynamically imported module|loading chunk [\w-]+ failed|importing a module script failed|error loading dynamically imported module|unable to preload css/i;
function isChunkLoadError(error) {
	if (!error) return false;
	if (typeof error === "string") return CHUNK_ERROR_MESSAGE_RE.test(error);
	if (error instanceof Error) {
		if (error.name === "ChunkLoadError") return true;
		return CHUNK_ERROR_MESSAGE_RE.test(error.message ?? "");
	}
	if (typeof error === "object" && "message" in error) {
		const msg = error.message;
		return typeof msg === "string" && CHUNK_ERROR_MESSAGE_RE.test(msg);
	}
	return false;
}
function triggerGuardedChunkReload(cooldownMs = DEFAULT_CHUNK_RELOAD_COOLDOWN_MS, storage, reloadFn) {
	const targetStorage = storage ?? (typeof window !== "undefined" ? window.sessionStorage : void 0);
	const triggerReload = reloadFn ?? (typeof window !== "undefined" ? () => window.location.reload() : void 0);
	if (!triggerReload) return false;
	const now = Date.now();
	try {
		if (targetStorage) {
			const rawPrev = targetStorage.getItem(CHUNK_RELOAD_STORAGE_KEY);
			const prevTs = rawPrev ? Number(rawPrev) : NaN;
			if (Number.isFinite(prevTs) && now - prevTs < cooldownMs) return false;
			targetStorage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
		}
	} catch {
		return false;
	}
	triggerReload();
	return true;
}
async function importWithChunkRecovery(loader, options) {
	try {
		return await loader();
	} catch (firstError) {
		if (!isChunkLoadError(firstError)) throw firstError;
		const delayMs = options?.retryDelayMs ?? 250;
		if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
		try {
			return await loader();
		} catch (secondError) {
			if (isChunkLoadError(secondError)) (options?.onReload ?? (() => triggerGuardedChunkReload()))();
			throw secondError;
		}
	}
}
function lazyNamedWithRecovery(loader, exportName) {
	return (0, import_react.lazy)(async () => {
		return { default: (await importWithChunkRecovery(loader))[exportName] };
	});
}
// src/app/AppRouter.tsx
var lazyNamed = lazyNamedWithRecovery;
var AdminDashboardPage = lazyNamed(() => __vitePreload(() => import("./AdminDashboardPage-DsotXZIB.js"), __vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12])), "AdminDashboardPage");
var PlansPage = lazyNamed(() => __vitePreload(() => import("./PlansPage-CAzbPlT5.js"), __vite__mapDeps([13,1,2,3,6,8,4,9,10,11,12,14])), "PlansPage");
var PlatformSettingsPage = lazyNamed(() => __vitePreload(() => import("./PlatformSettingsPage-BO-Ujnk_.js"), __vite__mapDeps([15,1,2,3,16,6,8,4,9,10,11,12])), "PlatformSettingsPage");
var ShopDetailPage = lazyNamed(() => __vitePreload(() => import("./ShopDetailPage-CZ5D3muQ.js"), __vite__mapDeps([17,1,2,3,4,6,7,8,9,10,11,12,14])), "ShopDetailPage");
var ShopsListPage = lazyNamed(() => __vitePreload(() => import("./ShopsListPage-DRUNGfvN.js"), __vite__mapDeps([18,1,2,3,4,5,6,7,8,9,10,11,12,14])), "ShopsListPage");
var SubscriptionsPage = lazyNamed(() => __vitePreload(() => import("./SubscriptionsPage-Bp8KVaTr.js"), __vite__mapDeps([19,1,2,3,4,5,6,7,8,9,10,11,12])), "SubscriptionsPage");
var ForcePasswordChangePage = lazyNamed(() => __vitePreload(() => import("./ForcePasswordChangePage-BqndW0rn.js"), __vite__mapDeps([20,1,3,16,2])), "ForcePasswordChangePage");
var LoginPage = lazyNamed(() => __vitePreload(() => import("./LoginPage-Bi1JxR13.js"), __vite__mapDeps([21,1,2,3,9,16])), "LoginPage");
var EmployeeDashboardPage = lazyNamed(() => __vitePreload(() => import("./EmployeeDashboardPage-QBqY7M-l.js"), __vite__mapDeps([22,1,2,3,4,5,6,7,8,9,10,23,12])), "EmployeeDashboardPage");
var EmployeeDeliveriesPage = lazyNamed(() => __vitePreload(() => import("./EmployeeDeliveriesPage-Dn5UCQJw.js"), __vite__mapDeps([24,1,2,3,5,6,7,8,4,9,10,25,23,12])), "EmployeeDeliveriesPage");
var EmployeePickupsPage = lazyNamed(() => __vitePreload(() => import("./EmployeePickupsPage-Bew8o3tq.js"), __vite__mapDeps([26,2,1,3,8,4,9,10,23,27,28,12])), "EmployeePickupsPage");
var EmployeeProfilePage = lazyNamed(() => __vitePreload(() => import("./EmployeeProfilePage-Dxr3Q2XL.js"), __vite__mapDeps([29,1,2,3,16,6,9,7,8,4,10,23,30,12])), "EmployeeProfilePage");
var CustomerHomePage = lazyNamed(() => __vitePreload(() => import("./CustomerHomePage-DXTR6C6e.js"), __vite__mapDeps([31,1,2,3,4,6,7,32,33,12,34,35])), "CustomerHomePage");
var CustomerMyMilkPage = lazyNamed(() => __vitePreload(() => import("./CustomerMyMilkPage-COeXJ2y8.js"), __vite__mapDeps([36,1,2,3,4,6,7,32,33,12,34,35])), "CustomerMyMilkPage");
var CustomerCalendarPage = lazyNamed(() => __vitePreload(() => import("./CustomerCalendarPage-D768P9AY.js"), __vite__mapDeps([37,1,2,3,4,6,32,33,12,34,35])), "CustomerCalendarPage");
var CustomerProfilePage = lazyNamed(() => __vitePreload(() => import("./CustomerProfilePage-BrWqlLLV.js"), __vite__mapDeps([38,1,2,3,16,6,7,10,32,4,33,12])), "CustomerProfilePage");
var CustomerBillsPage = (0, import_react.lazy)(() => __vitePreload(() => import("./CustomerBillsPage-DluIimJR.js").then((m) => ({ default: m.CustomerBillsPage })), __vite__mapDeps([39,1,2,3,4,6,32,33,40,12,34])));
var CustomerDetailPage = lazyNamed(() => __vitePreload(() => import("./CustomerDetailPage-BTG_WrwN.js"), __vite__mapDeps([41,1,2,3,4,6,7,8,9,10,42,43,44,12,45,46,5,25,47,28,48,14,33,49,50,51,52,40,53,54,55])), "CustomerDetailPage");
var CustomerSubscriptionsOverviewPage = lazyNamed(() => __vitePreload(() => import("./CustomerSubscriptionsOverviewPage-BmUTTwlQ.js"), __vite__mapDeps([56,1,2,3,4,5,6,7,8,9,10,46,28,43,42,12])), "CustomerSubscriptionsOverviewPage");
var CustomersListPage = lazyNamed(() => __vitePreload(() => import("./CustomersListPage-DVT9Ks15.js"), __vite__mapDeps([57,1,2,3,4,5,6,7,8,9,10,42,43,44,12,58,45,46,48,28,14,33])), "CustomersListPage");
var DailyRequirementsPage = lazyNamed(() => __vitePreload(() => import("./DailyRequirementsPage-728AqMkK.js"), __vite__mapDeps([59,1,2,3,4,5,6,8,9,10,46,12])), "DailyRequirementsPage");
var DeliveriesPage = lazyNamed(() => __vitePreload(() => import("./DeliveriesPage-CKurWjrT.js"), __vite__mapDeps([60,1,2,3,4,5,6,7,8,9,10,25,28,43,42,12])), "DeliveriesPage");
var EmployeeDetailPage = lazyNamed(() => __vitePreload(() => import("./EmployeeDetailPage-DjJ2_Le4.js"), __vite__mapDeps([61,1,2,3,4,6,7,8,9,10,43,42,30,12,5,47])), "EmployeeDetailPage");
var EmployeesListPage = lazyNamed(() => __vitePreload(() => import("./EmployeesListPage-DsB7stvM.js"), __vite__mapDeps([62,1,2,3,4,5,6,7,8,9,10,43,42,30,12])), "EmployeesListPage");
var ExpensesPage = lazyNamed(() => __vitePreload(() => import("./ExpensesPage-t-ghEcLs.js"), __vite__mapDeps([63,1,2,3,5,6,8,4,9,10,51,42,12])), "ExpensesPage");
var FinanceReportsPage = lazyNamed(() => __vitePreload(() => import("./FinanceReportsPage-BxD3Hss4.js"), __vite__mapDeps([64,1,2,3,4,5,6,8,9,10,51,42,12,50,7,52,40])), "FinanceReportsPage");
var InvoiceDetailPage = lazyNamed(() => __vitePreload(() => import("./InvoiceDetailPage-Do6R3osu.js"), __vite__mapDeps([65,1,2,3,4,6,8,9,10,51,42,12,66,52,40,53,54,55])), "InvoiceDetailPage");
var MonthlyInvoicesPage = lazyNamed(() => __vitePreload(() => import("./MonthlyInvoicesPage-k6jLQJ1f.js"), __vite__mapDeps([67,1,2,3,4,5,6,8,9,10,51,42,12,43,66,52,40,53])), "MonthlyInvoicesPage");
var PaymentDetailPage = lazyNamed(() => __vitePreload(() => import("./PaymentDetailPage-BmgdHjYk.js"), __vite__mapDeps([68,1,2,3,4,6,8,9,10,51,42,12,55,52,40])), "PaymentDetailPage");
var PaymentsPage = lazyNamed(() => __vitePreload(() => import("./PaymentsPage-M12Xg_TR.js"), __vite__mapDeps([69,1,2,3,4,5,6,8,9,10,51,42,12,54,55,52,40])), "PaymentsPage");
var OperationsCalendarPage = lazyNamed(() => __vitePreload(() => import("./OperationsCalendarPage-DxqB24SP.js"), __vite__mapDeps([70,1,2,3,4,6,7,8,9,10,47,43,42,12])), "OperationsCalendarPage");
var PosFoundationPage = lazyNamed(() => __vitePreload(() => import("./PosFoundationPage-R80LimK-.js"), __vite__mapDeps([71,1,2,3,4,5,6,8,9,10,23,44,30,12])), "PosFoundationPage");
var ProductsPage = lazyNamed(() => __vitePreload(() => import("./ProductsPage-B75hWQ3d.js"), __vite__mapDeps([72,1,2,3,5,6,7,8,4,9,10,28,12,73])), "ProductsPage");
var RoutesPage = lazyNamed(() => __vitePreload(() => import("./RoutesPage-HEDW_8wZ.js"), __vite__mapDeps([74,1,2,3,5,6,7,8,4,9,10,43,42])), "RoutesPage");
var ShopDashboardPage = lazyNamed(() => __vitePreload(() => import("./ShopDashboardPage-CFviFaVe.js"), __vite__mapDeps([75,1,2,3,4,6,7,8,9,10,44,12])), "ShopDashboardPage");
var ShopHolidaysPage = lazyNamed(() => __vitePreload(() => import("./ShopHolidaysPage-DL1jbb5C.js"), __vite__mapDeps([76,1,2,3,5,6,7,8,4,9,10,47,12])), "ShopHolidaysPage");
var ShopMorePage = lazyNamed(() => __vitePreload(() => import("./ShopMorePage-C7nU0R-l.js"), __vite__mapDeps([77,3,1,4,9,2,8,10])), "ShopMorePage");
var ShopOperationsPage = lazyNamed(() => __vitePreload(() => import("./ShopOperationsPage-DPzVlS2T.js"), __vite__mapDeps([78,3,1,4,8,9,2,10])), "ShopOperationsPage");
var ShopOnboardingWizardPage = lazyNamed(() => __vitePreload(() => import("./ShopOnboardingWizardPage-DqFB0sEA.js"), __vite__mapDeps([79,1,2,3,4,6,7,8,9,10,28,43,42,44,12,30,58,48,14,80,73,49,46])), "ShopOnboardingWizardPage");
var ShopPickupsPage = lazyNamed(() => __vitePreload(() => import("./ShopPickupsPage-DsVDzE6k.js"), __vite__mapDeps([81,8,1,3,4,9,2,10,27,23,28,12])), "ShopPickupsPage");
var ShopSettingsPage = lazyNamed(() => __vitePreload(() => import("./ShopSettingsPage-JVK06Spv.js"), __vite__mapDeps([82,1,2,3,4,16,6,8,9,10,44,12,14,80])), "ShopSettingsPage");
var ShopSubscriptionPage = lazyNamed(() => __vitePreload(() => import("./ShopSubscriptionPage-ByLGdXlm.js"), __vite__mapDeps([83,1,2,3,6,7,8,4,9,10,44,12,14])), "ShopSubscriptionPage");
function getHomePathForRole(role) {
	switch (role) {
		case "SUPER_ADMIN": return "/admin";
		case "SHOP_OWNER": return "/shop";
		case "DELIVERY_EMPLOYEE": return "/employee";
		case "CUSTOMER": return "/customer";
	}
}
var SLOW_ROUTE_LOAD_MS = 12e3;
function RouteLoadingFallback() {
	const [isSlow, setIsSlow] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const timer = setTimeout(() => {
			setIsSlow(true);
		}, SLOW_ROUTE_LOAD_MS);
		return () => clearTimeout(timer);
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen bg-[#F8F1E3]/45 flex flex-col items-center justify-center gap-4 px-4 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
				variant: "full",
				size: "lg"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium text-[#193E52]",
				children: i18n.t("pwa:router.loadingWorkspace", { defaultValue: "Loading your workspace..." })
			}),
			isSlow && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold text-[#193E52]",
						children: i18n.t("pwa:router.loadingTakingLongTitle", { defaultValue: "Taking longer than expected" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-slate-600",
						children: i18n.t("pwa:router.loadingTakingLongBody", { defaultValue: "The server may be waking up or your connection is slow. You can wait or reload." })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => window.location.reload(),
						className: "mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
						children: i18n.t("pwa:router.reloadApp", { defaultValue: "Reload App" })
					})
				]
			})
		]
	});
}
var ChunkErrorBoundary = class extends import_react.Component {
	constructor(..._args) {
		super(..._args);
		this.state = { error: null };
	}
	static getDerivedStateFromError(error) {
		return { error };
	}
	componentDidUpdate(prevProps) {
		if (prevProps.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
	}
	componentDidCatch(_error, _info) {}
	render() {
		if (!this.state.error) return this.props.children;
		const isChunk = isChunkLoadError(this.state.error);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "min-h-screen bg-[#F8F1E3]/45 flex flex-col items-center justify-center px-4 py-8",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mb-4 flex justify-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyDoodhLogo, {
							variant: "full",
							size: "md"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-lg font-bold text-[#193E52]",
						children: isChunk ? i18n.t("pwa:router.chunkUpdateTitle", { defaultValue: "App update available" }) : i18n.t("pwa:router.pageErrorTitle", { defaultValue: "Unable to open this page" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-slate-600",
						children: isChunk ? i18n.t("pwa:router.chunkUpdateBody", { defaultValue: "A newer version of DailyDoodh was deployed. Please reload to continue." }) : i18n.t("pwa:router.pageErrorBody", { defaultValue: "Something went wrong while loading this screen. Please retry or reload." })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 flex flex-col sm:flex-row gap-2.5 justify-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => window.location.reload(),
							className: "min-h-[44px] rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer",
							children: i18n.t("pwa:router.reloadApp", { defaultValue: "Reload App" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => this.setState({ error: null }),
							className: "min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer",
							children: i18n.t("pwa:router.tryAgain", { defaultValue: "Try Again" })
						})]
					})
				]
			})
		});
	}
};
function AppRouter() {
	const { user, moduleEntitlements, employeePermissions, isLoading } = useAuth();
	const location = useLocation();
	if (isLoading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RouteLoadingFallback, {});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChunkErrorBoundary, {
		resetKey: `guest:${location.pathname}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RouteLoadingFallback, {}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Routes, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
				path: "/login",
				element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoginPage, {})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
				path: "*",
				element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
					to: "/login",
					replace: true
				})
			})] })
		})
	});
	if (user.mustChangePassword) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChunkErrorBoundary, {
		resetKey: `pwd:${user._id}:${location.pathname}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RouteLoadingFallback, {}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Routes, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
				path: "/change-password",
				element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ForcePasswordChangePage, {})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
				path: "*",
				element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
					to: "/change-password",
					replace: true
				})
			})] })
		})
	});
	const shopCanHomeDelivery = moduleEntitlements ? moduleEntitlements.canUseHomeDelivery || moduleEntitlements.expiredModules.includes("DELIVERY") || moduleEntitlements.revokedModules.includes("DELIVERY") : true;
	const shopCanStorePickup = moduleEntitlements ? moduleEntitlements.canUseStorePickup || moduleEntitlements.expiredModules.includes("PICKUP") || moduleEntitlements.revokedModules.includes("PICKUP") : true;
	const shopCanPos = moduleEntitlements ? moduleEntitlements.canUsePos || moduleEntitlements.expiredModules.includes("POS") || moduleEntitlements.revokedModules.includes("POS") : true;
	const shopCanSubscriptions = moduleEntitlements ? shopCanHomeDelivery || shopCanStorePickup : true;
	const canEmployeeHomeDelivery = (employeePermissions == null ? true : employeePermissions.canHandleHomeDelivery !== false) && shopCanHomeDelivery;
	const canEmployeeStorePickup = employeePermissions?.canHandleStorePickup === true && shopCanStorePickup;
	const canEmployeePosSales = employeePermissions?.canHandlePosSales === true && shopCanPos;
	const hasEmployeePosPermission = employeePermissions?.canHandlePosSales === true;
	const defaultHome = user.role === "DELIVERY_EMPLOYEE" && !canEmployeeHomeDelivery ? canEmployeeStorePickup ? "/employee/pickups" : canEmployeePosSales ? "/employee/pos" : "/employee/profile" : getHomePathForRole(user.role);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChunkErrorBoundary, {
		resetKey: `${user._id}:${user.role}:${location.pathname}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RouteLoadingFallback, {}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Routes, { children: [
				user.role === "SUPER_ADMIN" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/admin",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminDashboardPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/admin/shops",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopsListPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/admin/shops/:id",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopDetailPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/admin/plans",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlansPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/admin/subscriptions",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubscriptionsPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/admin/settings",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlatformSettingsPage, {})
					})
				] }),
				user.role === "SHOP_OWNER" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopDashboardPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/setup",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopOnboardingWizardPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/customers",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomersListPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/customers/:id",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerDetailPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/employees",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmployeesListPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/employees/:id",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmployeeDetailPage, {})
					}),
					shopCanHomeDelivery && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/routes",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoutesPage, {})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/deliveries",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DeliveriesPage, {})
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/operations",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopOperationsPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/more",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopMorePage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/settings",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopSettingsPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/subscription",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopSubscriptionPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/products",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProductsPage, {})
					}),
					shopCanSubscriptions && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/subscriptions",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerSubscriptionsOverviewPage, {})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/requirements",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DailyRequirementsPage, {})
					})] }),
					shopCanStorePickup && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/pickups",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopPickupsPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/pos",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PosFoundationPage, { mode: "shop" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/operations/calendar",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OperationsCalendarPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/holidays",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShopHolidaysPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/billing",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonthlyInvoicesPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/invoices/:id",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceDetailPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/payments",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentsPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/payments/:id",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentDetailPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/expenses",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExpensesPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/shop/reports",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FinanceReportsPage, {})
					})
				] }),
				user.role === "DELIVERY_EMPLOYEE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					canEmployeeHomeDelivery && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/employee",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmployeeDashboardPage, {})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/employee/deliveries",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmployeeDeliveriesPage, {})
					})] }),
					canEmployeeStorePickup && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/employee/pickups",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmployeePickupsPage, {})
					}),
					(canEmployeePosSales || hasEmployeePosPermission) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/employee/pos",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PosFoundationPage, { mode: "employee" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/employee/profile",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmployeeProfilePage, {})
					})
				] }),
				user.role === "CUSTOMER" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/customer",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerHomePage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/customer/my-milk",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerMyMilkPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/customer/calendar",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerCalendarPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/customer/bills",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerBillsPage, {})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
						path: "/customer/profile",
						element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerProfilePage, {})
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, {
					path: "*",
					element: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
						to: defaultHome,
						replace: true
					})
				})
			] })
		})
	});
}
// src/App.tsx
function App() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppProviders, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppRouter, {}) });
}
// src/main.tsx
if (typeof window !== "undefined") window.addEventListener("vite:preloadError", (event) => {
	event.preventDefault();
	triggerGuardedChunkReload();
});
(0, import_client.createRoot)(document.getElementById("root")).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(App, {}));
export { i18n as A, WebPlugin as C, resolveApiUrl as D, isNativeCapacitorPlatform as E, useTranslation as F, __vitePreload as M, LOCALE_DISPLAY_META as N, changeAppLanguage as O, SUPPORTED_LOCALES as P, nativeAuthSession as S, registerPlugin as T, notifyUnauthorizedResponse as _, shareAuthenticatedDocument as a, getAuthFetchCredentials as b, useOnlineStatus as c, createEmptyPosDraftCart as d, loadPosDraftCart as f, apiRequest as g, ApiClientError as h, saveAuthenticatedDocument as i, normalizeLocale as j, getCurrentLocale as k, useAuth as l, authApi as m, extractFilenameFromContentDisposition as n, validateDocumentResponse as o, savePosDraftCart as p, sanitizeDocumentFilename as r, Encoding as s, DailyDoodhLogo as t, clearPosDraftCart as u, subscribeColdStartStatus as v, buildRequestInit as w, isNativeTokenAuthActive as x, applyAuthHeadersForFetch as y };
