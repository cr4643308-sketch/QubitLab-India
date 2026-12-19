export type CyberTrack = 'networking' | 'ethical-hacking' | 'curriculum';

export interface CyberTopicEntry {
  id: string;
  track: CyberTrack;
  title: string;
  keywords: string[];
  hinglish: string;
  english: string;
}

export const CYBER_KNOWLEDGE_BASE: CyberTopicEntry[] = [
  // =========================================================================
  // TRACK A — NETWORKING & NETWORK SECURITY (1–10)
  // =========================================================================
  {
    id: 'networking-basics',
    track: 'networking',
    title: 'Networking Basics & Why Cybersecurity Needs It',
    keywords: ['networking basics', 'why networking', 'attack surface', 'how devices communicate', 'lan', 'wan', 'network security'],
    hinglish: `**Networking Basics** ka simple matlab hai: do ya zyada devices aapas mein data kaise bhejte hain. Isko postal system samjho — **IP address** aapka ghar ka pata hai, **MAC address** aapke ghar ka nameplate hai, aur **Port** ghar ka room number hai.

### Cybersecurity ke liye zaroori kyu hai?
- Har open port ya running service ek potential **attack surface** hoti hai.
- Jab tak traffic flow samajh nahi aata, tab tak anomalous packets ya unauthorized connections spot karna mushkil hota hai.
- **Defense rule:** *You cannot secure what you do not understand.*

\`\`\`bash
# Authorized local network checks (Linux / macOS / Windows)
ip addr show      # Apna IP aur network interface dekho
ip route          # Default gateway (router) pata karo
ping -c 4 8.8.8.8 # Basic connectivity test
\`\`\`

- **Interview point:** LAN (local network), WAN (internet scale), aur default gateway ka difference clear rakho. Hamesha sirf apne authorized lab network par practice karo.`,
    english: `**Networking Basics** explain how devices exchange data across local networks and the internet. Think of it like a postal system: an **IP address** is the building address, a **MAC address** is the physical hardware label, and a **Port** is the apartment number where a specific app listens.

### Why Cybersecurity Depends on It
- Every exposed host, protocol, and open port adds to your **attack surface**.
- Without understanding normal packet flow, defenders cannot spot unusual traffic or misconfigurations.
- **Core rule:** *You cannot secure what you do not understand.*

\`\`\`bash
# Basic checks on your own machine or authorized lab
ip addr show      # View interfaces and IP addresses
ip route          # Check default gateway (router)
ping -c 4 8.8.8.8 # Verify reachability
\`\`\`

- **Interview takeaway:** Know the difference between LAN, WAN, switches (Layer 2), and routers (Layer 3), and always restrict testing to authorized labs.`,
  },
  {
    id: 'osi-tcp-ip',
    track: 'networking',
    title: 'OSI Model vs TCP/IP Model',
    keywords: ['osi', 'tcp/ip', 'tcp ip', '7 layers', 'osi layers', 'physical', 'data link', 'network layer', 'transport layer', 'application layer', 'model'],
    hinglish: `**OSI Model** ek 7-layer reference map hai aur **TCP/IP Model** real internet ka 4-layer practical version hai. Isko **letter bhejne** ki process samjho: aap letter likhte ho (Application), envelope mein seal karte ho (Presentation/Transport), address likhte ho (Network), courier van mein jaata hai (Data Link), aur road par travel karta hai (Physical).

### 7 OSI Layers mapped to 4 TCP/IP Layers
- **L7 Application, L6 Presentation, L5 Session → Application:** HTTP/HTTPS, DNS, SSH (risks: SQLi, XSS, weak auth)
- **L4 Transport → Transport:** TCP, UDP (risks: port exposure, flooding)
- **L3 Network → Internet:** IP, ICMP (risks: IP spoofing, routing issues)
- **L2 Data Link, L1 Physical → Network Access:** Ethernet, ARP, WiFi (risks: ARP poisoning, rogue access points)

\`\`\`text
OSI (7 Layers)                  TCP/IP (4 Layers)
--------------------------------------------------
7. Application  }
6. Presentation }  ---------->  4. Application
5. Session      }
4. Transport    ------------->  3. Transport
3. Network      ------------->  2. Internet
2. Data Link    }
1. Physical     }  ---------->  1. Network Access
\`\`\`

- **Exam tip:** Mnemonic yaad rakho — **Please Do Not Throw Sausage Pizza Away** (Physical → Application). Defense har layer par lagti hai (**Defense in Depth**).`,
    english: `The **OSI Model** is a 7-layer conceptual blueprint, while the **TCP/IP Model** is the 4-layer practical architecture powering the modern internet. Imagine shipping a parcel: you prepare the message, box and label it, pick a route, hand it to a local courier, and send it down the road.

### OSI to TCP/IP Mapping
- **Application / Presentation / Session (L7–L5) → Application:** HTTP/HTTPS, DNS, SSH *(Defenses: WAF, TLS, input validation)*
- **Transport (L4) → Transport:** TCP, UDP *(Defenses: stateful firewalls, rate limiting)*
- **Network (L3) → Internet:** IP, ICMP *(Defenses: ACLs, routing validation)*
- **Data Link / Physical (L2–L1) → Network Access:** Ethernet, ARP, WiFi *(Defenses: Dynamic ARP Inspection, WPA3)*

\`\`\`text
OSI (7 Layers)                  TCP/IP (4 Layers)
--------------------------------------------------
7. Application  }
6. Presentation }  ---------->  4. Application
5. Session      }
4. Transport    ------------->  3. Transport
3. Network      ------------->  2. Internet
2. Data Link    }
1. Physical     }  ---------->  1. Network Access
\`\`\`

- **Interview takeaway:** Memorize the PDU per layer — Bits (L1), Frames (L2), Packets (L3), Segments (L4), Data (L5–L7).`,
  },
  {
    id: 'ip-subnetting-cidr',
    track: 'networking',
    title: 'IP Addressing, Subnetting & CIDR Notation',
    keywords: ['ip addressing', 'subnetting', 'subnet', 'cidr', 'ipv4', 'ipv6', '/24', '/16', '/8', 'private ip', 'public ip', 'subnet mask'],
    hinglish: `**IP Address** har device ka logical address hai. **IPv4** 32-bit hota hai (e.g. \`192.168.1.10\`), aur **IPv6** 128-bit hota hai taaki addresses khatam na hon.

### Private vs Public IP & CIDR
- **Private IPs** (sirf LAN ke andar, router NAT karta hai): \`10.0.0.0/8\`, \`172.16.0.0/12\`, \`192.168.0.0/16\`.
- **Public IPs:** Direct internet par routable addresses.
- **CIDR Notation (\`/n\`):** Batata hai ki kitne bits **Network ID** ke liye fixed hain aur baaki **Hosts** ke liye hain.

\`\`\`text
CIDR   Subnet Mask        Total IPs      Usable Hosts
------------------------------------------------------
/8     255.0.0.0          16,777,216     16,777,214
/16    255.255.0.0        65,536         65,534
/24    255.255.255.0      256            254
/26    255.255.255.192    64             62
Formula: Usable Hosts = 2^(32 - n) - 2
\`\`\`

- **Defense & Interview point:** Subnetting se network segmentation hoti hai — guest WiFi aur production database alag subnets mein hone se blast radius kam hota hai.`,
    english: `An **IP Address** uniquely identifies a device on a network. **IPv4** uses 32 bits (~4.3 billion addresses), while **IPv6** uses 128 bits to solve exhaustion.

### Private vs Public & CIDR Quick Math
- **Private ranges (RFC 1918):** \`10.0.0.0/8\`, \`172.16.0.0/12\`, \`192.168.0.0/16\` (not directly routable on the public internet).
- **Public IPs:** Globally routable addresses assigned by ISPs.
- **CIDR (\`/n\`):** Indicates how many leading bits represent the network prefix.

\`\`\`text
CIDR   Subnet Mask        Total IPs      Usable Hosts
------------------------------------------------------
/8     255.0.0.0          16,777,216     16,777,214
/16    255.255.0.0        65,536         65,534
/24    255.255.255.0      256            254
/26    255.255.255.192    64             62
Formula: Usable Hosts = 2^(32 - n) - 2
\`\`\`

- **Defensive takeaway:** Two addresses are reserved in every IPv4 subnet (network ID and broadcast). Segmentation limits lateral movement inside organizations.`,
  },
  {
    id: 'core-protocols',
    track: 'networking',
    title: 'Core Protocols (TCP, UDP, DNS, ARP, DHCP, HTTP/HTTPS)',
    keywords: ['core protocols', 'tcp vs udp', 'udp', '3-way handshake', 'three way handshake', 'dns', 'arp', 'dhcp', 'http', 'https', 'port 53', 'port 443', 'port 80'],
    hinglish: `Protocols woh rules hain jo devices ko reliable tareeke se baat karne dete hain.

### Key Protocols & Analogy
- **TCP (Reliable — Registered Post):** Data bhejne se pehle **3-way handshake** (\`SYN → SYN-ACK → ACK\`) karta hai. Web, email, SSH mein use hota hai.
- **UDP (Fast — Live Cricket Commentary):** No handshake, low latency. Video calls, gaming, aur DNS queries mein use hota hai.
- **DNS (Port 53):** Internet ki phonebook — domain name (\`qubitlab.in\`) ko IP mein badalta hai.
- **ARP:** LAN ke andar IP address ko hardware **MAC address** se map karta hai.
- **DHCP (Ports 67/68):** Naye device ko automatically IP, subnet mask, aur gateway assign karta hai (**DORA** process).
- **HTTP (80) vs HTTPS (443):** HTTP plain text hai; HTTPS **TLS encryption** use karta hai so data transit mein secure rahe.

\`\`\`text
TCP 3-Way Handshake:
Client  --- SYN --->      Server
Client  <-- SYN-ACK ---   Server
Client  --- ACK --->      Server
(Connection established)
\`\`\`

- **Interview point:** HTTPS always prefer karo aur HSTS enable rakho taaki plaintext HTTP downgrade prevent ho.`,
    english: `Network protocols define the rules for reliable communication between devices.

### Essential Protocols
- **TCP (Reliable):** Establishes state via a **3-way handshake** (\`SYN → SYN-ACK → ACK\`), guaranteeing delivery order (web, SSH, email).
- **UDP (Connectionless):** Minimal overhead and faster delivery for latency-sensitive traffic (streaming, DNS lookups, VoIP).
- **DNS (Port 53):** Resolves human-readable domains to IP addresses.
- **ARP:** Maps IPv4 addresses to local hardware MAC addresses on a LAN.
- **DHCP (Ports 67/68):** Dynamically assigns IPs via the **DORA** flow (Discover, Offer, Request, Acknowledge).
- **HTTP (80) vs HTTPS (443):** HTTPS wraps HTTP in **TLS encryption** to protect confidentiality and integrity.

\`\`\`text
TCP 3-Way Handshake:
Client  --- SYN --->      Server
Client  <-- SYN-ACK ---   Server
Client  --- ACK --->      Server
\`\`\`

- **Exam takeaway:** Remember default ports (DNS 53, HTTP 80, HTTPS 443, SSH 22) and why encrypting traffic with TLS defeats passive eavesdropping.`,
  },
  {
    id: 'wireshark',
    track: 'networking',
    title: 'Packet Analysis with Wireshark',
    keywords: ['wireshark', 'packet analysis', 'display filter', 'tcp stream', 'tcp.port', 'ip.addr', 'pcap'],
    hinglish: `**Wireshark** network ka **CCTV + microscope** hai — aapke apne authorized interface se guzarne wale packets ko capture aur inspect karta hai taaki debugging aur threat detection easy ho.

### Essential Display Filters
\`\`\`text
http                         # Only HTTP traffic
dns                          # Only DNS queries & responses
tcp.port == 443              # Traffic on port 443 (HTTPS)
ip.addr == 192.168.1.10      # Packets to or from this IP
tcp.flags.syn == 1 && tcp.flags.ack == 0  # New TCP connection attempts
\`\`\`

- **Follow TCP Stream:** Kisi bhi packet par right-click → *Follow → TCP Stream* karke poori conversation sequential order mein padho (HTTP plaintext dikhega, HTTPS encrypted dikhega).
- **Legal reminder:** Packet capture sirf apne system, college lab, ya written authorization wale network par karo.`,
    english: `**Wireshark** acts like a network microscope that lets engineers capture and inspect packets for troubleshooting, protocol learning, and defensive incident analysis.

### High-Value Display Filters
\`\`\`text
http                         # Filter HTTP requests/responses
dns                          # Inspect DNS resolution traffic
tcp.port == 80               # Show traffic involving port 80
ip.addr == 192.168.1.10      # Focus on one host IP
tcp.flags.syn == 1 && tcp.flags.ack == 0  # Initial SYN requests
\`\`\`

- **Follow TCP Stream:** Right-click a packet → *Follow → TCP Stream* to reconstruct the full session transcript. Notice why unencrypted HTTP exposes payloads while TLS-protected HTTPS keeps data unreadable.
- **Ethics note:** Capture traffic only on interfaces and networks you own or have explicit permission to monitor.`,
  },
  {
    id: 'nmap',
    track: 'networking',
    title: 'Network Scanning & Recon with Nmap',
    keywords: ['nmap', 'network scanning', '-ss', '-sv', '-o', '-a', '-p', 'syn scan', 'port scan', 'cheatsheet'],
    hinglish: `**Nmap** (Network Mapper) ek authorized auditing tool hai jo check karta hai ki lab network par kaunse hosts active hain aur kaunse ports/services open hain — jaise kisi building mein **security guard** check kare ki kaunse doors lock hain.

### Core Authorized-Lab Flags
\`\`\`bash
# Replace 192.168.56.101 with your own lab VM IP
nmap -sS 192.168.56.101       # SYN scan (half-open, needs sudo)
nmap -sV 192.168.56.101       # Service version detection
nmap -O  192.168.56.101       # OS fingerprinting (needs sudo)
nmap -p 22,80,443 192.168.56.101  # Specific port targeting
nmap -A  192.168.56.101       # Aggressive (OS, version, scripts)
\`\`\`

- **Defensive takeaway:** Defenders run Nmap on **their own assets** to find accidentally exposed ports (e.g. dev databases) and close or firewall them before attackers see them.
- **Legal reminder:** Active scanning without written permission can violate cyber laws — always use local VMs like Metasploitable or TryHackMe/HackTheBox labs.`,
    english: `**Nmap** is an industry-standard auditing tool used by administrators and security testers to discover live hosts, open ports, and service versions in authorized environments.

### Common Reference Flags (Authorized Labs Only)
\`\`\`bash
# Always target your own lab VM or authorized scope
nmap -sS 192.168.56.101           # TCP SYN scan (half-open)
nmap -sV 192.168.56.101           # Detect running service versions
nmap -O  192.168.56.101           # Operating system detection
nmap -p 22,80,443 192.168.56.101  # Target specific ports
nmap -A  192.168.56.101           # Combined version, OS, and scripts
\`\`\`

- **Defensive view:** Regular self-scanning highlights stale services and forgotten open ports so teams can enforce least-exposure firewall rules.
- **Legal note:** Never scan external systems without documented authorization.`,
  },
  {
    id: 'mitm-arp-dns',
    track: 'networking',
    title: 'MITM Attacks, ARP Poisoning & DNS Spoofing (Conceptual & Defense)',
    keywords: ['mitm', 'man in the middle', 'arp poisoning', 'arp spoofing', 'dns spoofing', 'dns cache poisoning', 'dai'],
    hinglish: `**MITM (Man-in-the-Middle)** ko aise samjho ki koi beech mein khada hokar do doston ke letters padh ya badal raha hai.

### Conceptual Flow
- **ARP Poisoning:** Local network par ARP trust-based protocol hai. Galat IP-to-MAC mapping bhejkar traffic attacker ke machine ke through divert kiya ja sakta hai.
- **DNS Spoofing:** Fake DNS answer return karke user ko original site ke bajaye galat IP par bhejne ka risk.

### Defenders kaise rokte hain?
\`\`\`text
Layer 2 Defense: Dynamic ARP Inspection (DAI) & DHCP Snooping
DNS Defense:     DNSSEC validation + DNS-over-HTTPS (DoH)
Transport:       HTTPS/TLS + HSTS (unencrypted credentials kabhi mat bhejo)
User Habit:      Untrusted public WiFi par VPN aur certificate warnings mat ignore karo
\`\`\`

- **Interview point:** HTTPS active hone par attacker ko **ciphertext** hi milta hai, plaintext passwords nahi — aur browser invalid certificate warning show karta hai.`,
    english: `A **Man-in-the-Middle (MITM)** attack intercepts communication between two parties who believe they are speaking directly to each other.

### High-Level Concepts
- **ARP Poisoning:** Because standard ARP lacks authentication, forged ARP replies can mislead local devices into routing traffic through an unintended host.
- **DNS Spoofing:** Returning manipulated DNS records redirects a domain lookup toward an unintended IP address.

### Key Defenses
\`\`\`text
Switch Level:  Dynamic ARP Inspection (DAI) + DHCP Snooping
DNS Level:     DNSSEC + encrypted DNS (DoH / DoT)
App Level:     Strict HTTPS/TLS with HSTS enabled
Network Habit: Avoid ignoring browser TLS certificate warnings
\`\`\`

- **Takeaway:** Always design applications to rely on authenticated TLS rather than trusting the local network medium.`,
  },
  {
    id: 'wifi-security',
    track: 'networking',
    title: 'WiFi Security Concepts (WPA2, Evil Twin, Deauth & WPA3)',
    keywords: ['wifi', 'wpa2', 'wpa3', 'evil twin', 'deauth', 'deauthentication', '4-way handshake', 'rogue ap'],
    hinglish: `WiFi wireless medium hai, isliye signals walls ke bahar bhi jaate hain — isi wajah se strong encryption zaroori hai.

### Core Concepts (Defensive Overview)
- **WPA2 & 4-Way Handshake:** Device aur router ek cryptographic handshake se session keys banate hain bina password directly bheje. Weak passwords offline dictionary guessing ke liye vulnerable hote hain.
- **Deauthentication Frames:** Management frames jo historically unencrypted the; unauthorized frames temporary disconnect cause kar sakte hain.
- **Evil Twin (Rogue AP):** Legitimate WiFi jaisa same SSID dikhane wala fake hotspot jo users ko connect hone ke liye confuse karta hai.

### Protection Checklist
\`\`\`text
1. Router ko WPA3 (SAE) par upgrade karo — offline guessing aur deauth se strong protection
2. Protected Management Frames (PMF / 802.11w) enable rakho
3. 14+ character random passphrase rakho aur WPS disable karo
4. Public WiFi par banking/logins ke liye VPN + HTTPS verify karo
\`\`\`

- **Legal context:** Wireless security concepts hamesha sirf apne home test router ya shielded authorized lab mein study karo.`,
    english: `Because WiFi broadcasts over radio waves, confidentiality and integrity depend on strong cryptographic standards rather than physical cables.

### Conceptual Risk Areas
- **WPA2 4-Way Handshake:** Proves passphrase knowledge without transmitting it in plaintext. Weak passwords remain vulnerable if handshake material is exposed offline.
- **Deauthentication Frames:** Historically unauthenticated management frames can force devices to briefly disconnect.
- **Evil Twin (Rogue AP):** A look-alike access point sharing a trusted SSID name to trick users into connecting.

### How to Defend Wireless Networks
\`\`\`text
- Upgrade to WPA3 (SAE handshake resists offline dictionary attacks)
- Enable Protected Management Frames (802.11w / PMF)
- Use a long, unique passphrase and disable legacy WPS
- Avoid trusting open SSIDs without verifying certificates or using a VPN
\`\`\``,
  },
  {
    id: 'firewalls-ids-ips-waf',
    track: 'networking',
    title: 'Firewalls, IDS/IPS & WAF Defense Mechanisms',
    keywords: ['firewall', 'ids', 'ips', 'waf', 'stateful', 'packet filtering', 'defense mechanisms', 'snort', 'suricata'],
    hinglish: `Isko ek **tech office security system** samjho:
- **Packet Filtering Firewall (Gate Guard):** Sirf IP aur port dekh kar allow/deny karta hai.
- **Stateful Firewall (Smart Guard):** Poori active connection state track karta hai (kisne request start ki).
- **IDS — Intrusion Detection System (CCTV Alarm):** Suspicious traffic detect karke alert bhejta hai, khud block nahi karta.
- **IPS — Intrusion Prevention System (Guard + Alarm):** Suspicious traffic ko real-time mein detect karke **block** bhi karta hai.
- **WAF — Web Application Firewall (App Filter):** HTTP/HTTPS layer (L7) par SQLi/XSS jaise malicious patterns rokta hai.

\`\`\`bash
# Example: Basic defensive UFW firewall rules on Ubuntu
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp     # SSH (restrict IP in production)
sudo ufw allow 443/tcp    # HTTPS
sudo ufw enable
\`\`\`

- **Interview point:** IDS sits *out-of-band* (monitoring copy), while IPS sits *inline* (traffic passes through it).`,
    english: `Think of network defense as layered security at an office building:
- **Packet Filtering Firewall:** Inspects basic headers (IP, port, protocol) against static rules.
- **Stateful Firewall:** Tracks active session state so unsolicited inbound replies are dropped.
- **IDS (Detection):** Monitors traffic *out-of-band* and raises alerts without interrupting packets.
- **IPS (Prevention):** Sits *inline* to actively drop suspicious traffic in real time.
- **WAF (Web Application Firewall):** Protects Layer 7 HTTP/HTTPS apps from web attack patterns like SQLi and XSS.

\`\`\`bash
# Example: Hardened Ubuntu host firewall baseline
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 443/tcp
sudo ufw enable
\`\`\`

- **Interview takeaway:** Know placement differences — **IDS** alerts passively; **IPS** blocks inline.`,
  },
  {
    id: 'pivoting-tunneling',
    track: 'networking',
    title: 'Pivoting, SSH Tunneling & Port Forwarding (Lab Architecture)',
    keywords: ['pivoting', 'tunneling', 'ssh tunneling', 'port forwarding', 'lateral movement', 'bastion', 'jump host'],
    hinglish: `**Pivoting** aur **Tunneling** ko aise samjho: ek secured room (internal subnet) bahar se band hai, lekin ek authorized **jump host / bastion server** dono networks se connected hai. Developers apni admin work ke liye encrypted SSH tunnel use karte hain.

### Common Authorized Admin Workflows
- **Local Port Forwarding (\`-L\`):** Apne laptop ke local port se internal service (e.g. dev database) ko encrypted SSH channel ke through access karna.
- **Dynamic Forwarding (\`-D\`):** Local SOCKS proxy banana authorized internal lab testing ke liye.

\`\`\`bash
# Legitimate SSH local port forwarding to an internal dev dashboard
ssh -L 8080:127.0.0.1:8080 devuser@bastion.example.internal
\`\`\`

- **Defensive takeaway:** Companies **Zero Trust**, strict network segmentation, MFA on bastion hosts, and monitoring unexpected internal SSH/port-forward traffic use karti hain taaki unauthorized pivoting block ho sake.`,
    english: `**Tunneling** encapsulates traffic inside an encrypted protocol (most commonly SSH) to reach internal resources securely, while **pivoting** refers to routing traffic through an intermediary host across network segments.

### Legitimate Engineering Example
\`\`\`bash
# Access an internal service safely through an authorized bastion host
ssh -L 8080:127.0.0.1:8080 devuser@bastion.example.internal
\`\`\`

- **Key concepts:** Local port forwarding (\`-L\`) exposes a remote internal port locally; Remote (\`-R\`) forwards in the opposite direction; Dynamic (\`-D\`) creates a SOCKS proxy.
- **Defensive controls:** Enforce Zero Trust segmentation, short-lived SSH certificates, MFA on jump hosts, and egress monitoring to prevent unauthorized lateral movement.`,
  },

  // =========================================================================
  // TRACK B — ETHICAL HACKING CORE MODULES (11–24)
  // =========================================================================
  {
    id: 'ethical-hacking-101',
    track: 'ethical-hacking',
    title: 'Ethical Hacking 101 (Hats, Boxes & Teams)',
    keywords: ['ethical hacking 101', 'white hat', 'black hat', 'grey hat', 'white box', 'black box', 'grey box', 'red team', 'blue team', 'purple team'],
    hinglish: `**Ethical Hacking** ka matlab hai written permission ke saath systems ki weaknesses find karna taaki attackers se pehle unhe fix kiya ja sake.

### Hats (Intent)
- **White Hat:** Authorized security professionals.
- **Black Hat:** Unauthorized malicious actors.
- **Grey Hat:** Bina permission check karna (legally risky — avoid karo).

### Testing Scope (Boxes)
- **Black Box:** Zero prior knowledge (simulates external view).
- **Grey Box:** Partial info (e.g. standard user account).
- **White Box:** Full source code & architecture access (deepest coverage).

### Security Teams
- **Red Team:** Authorized offense/emulation.
- **Blue Team:** Defense, SOC monitoring, incident response.
- **Purple Team:** Red + Blue collaboration to tighten detections.`,
    english: `**Ethical Hacking** evaluates security controls with explicit written authorization so weaknesses are fixed before real attackers find them.

### Classifications
- **White / Black / Grey Hat:** Defined by authorization and intent (always operate strictly as White Hat).
- **Black / Grey / White Box Testing:** Defined by how much internal information (none, partial, or full source/architecture) the assessor receives.
- **Red / Blue / Purple Teams:** Red simulates adversarial behavior, Blue defends and monitors, and Purple aligns both sides to measurably improve security posture.`,
  },
  {
    id: 'kali-linux-install',
    track: 'ethical-hacking',
    title: 'Installing Kali Linux & Lab Setup',
    keywords: ['kali linux', 'install kali', 'virtualbox', 'vmware', 'terminal fluency', 'linux lab'],
    hinglish: `**Kali Linux** ek Debian-based OS hai jo pre-installed defensive auditing aur networking utilities ke saath aata hai.

### Clean Laptop Setup
1. **VirtualBox** ya **VMware Workstation Player** install karo.
2. Official **kali.org** se verified VM image download karo (checksum verify karna good habit hai).
3. Network mode **NAT** ya isolated **Host-Only** rakho jab tak local lab chal rahi ho.
4. Default password immediately change karo aur snapshot lo.

\`\`\`bash
# First-time update inside your Kali VM
sudo apt update && sudo apt full-upgrade -y
ls -la /usr/share/wordlists/
\`\`\`

- **Why terminal matters:** GUI tools slow ho sakte hain aur automation nahi dete; CLI fluency real jobs mein sabse zyada count hoti hai.`,
    english: `**Kali Linux** is a Debian-based distribution bundling hundreds of security auditing, forensics, and networking utilities for authorized testing labs.

### Safe Setup Steps
1. Install **VirtualBox** or **VMware** on your host machine.
2. Download an official pre-built VM image from **kali.org** and verify its SHA256 checksum.
3. Keep vulnerable practice VMs on an **isolated Host-Only / Internal network** inside the hypervisor.
4. Change default credentials and take a clean snapshot before making changes.

\`\`\`bash
# Keep your authorized Kali lab updated
sudo apt update && sudo apt full-upgrade -y
\`\`\``,
  },
  {
    id: 'cyber-kill-chain',
    track: 'ethical-hacking',
    title: 'Cyber Kill Chain vs 5-Phase Methodology',
    keywords: ['cyber kill chain', 'lockheed martin', '7 phases', '5 phase', 'methodology', 'weaponization', 'c2', 'actions on objectives'],
    hinglish: `**Lockheed Martin Cyber Kill Chain** ek attacker ke lifecycle ko 7 steps mein map karti hai — defender ko sirf **ek link break** karna hota hai incident rokne ke liye.

### 7 Phases of Cyber Kill Chain
1. **Reconnaissance** — Public info gathering
2. **Weaponization** — Payload/artifact preparation
3. **Delivery** — Email/link/file delivery
4. **Exploitation** — Triggering a weakness
5. **Installation** — Establishing foothold
6. **Command & Control (C2)** — Remote channel
7. **Actions on Objectives** — Data theft/impact

### 5-Phase Ethical Hacking Methodology
1. Reconnaissance → 2. Scanning → 3. Authorized Validation → 4. Post-Test Analysis → 5. **Reporting & Remediation** (most important for White Hat professionals!).`,
    english: `The **Cyber Kill Chain** (developed by Lockheed Martin) models an intrusion across 7 sequential stages. Defenders only need to disrupt **one stage** to stop the overall chain.

### 7 Stages vs 5-Phase Assessment Methodology
- **Kill Chain (7):** Reconnaissance → Weaponization → Delivery → Exploitation → Installation → Command & Control (C2) → Actions on Objectives.
- **Ethical Hacking Methodology (5):** Reconnaissance → Scanning & Enumeration → Authorized Validation → Persistence/Scope Review → **Clear Reporting & Remediation**.

- **Interview point:** Emphasize that *written reporting with actionable fixes* is what makes an ethical security test valuable.`,
  },
  {
    id: 'reconnaissance',
    track: 'ethical-hacking',
    title: 'Intro to Reconnaissance (Passive vs Active)',
    keywords: ['reconnaissance', 'passive recon', 'active recon', 'osint', 'recon'],
    hinglish: `**Reconnaissance (Recon)** target ke baare mein scope-authorized information samajhne ka first phase hai.

- **Passive Recon (OSINT):** Target server ko direct touch kiye bina public sources padhna (WHOIS, DNS caches, public docs, LinkedIn). Detection risk zero ke paas hota hai.
- **Active Recon:** Direct packets bhejna (port checks, HTTP banner grabbing, web crawling). Accurate data milta hai, par logs aur IDS alerts trigger ho sakte hain.

\`\`\`text
Passive: Public web archives, WHOIS, Certificate Transparency logs
Active:  Direct ping, Nmap scan, directory audit (written permission mandatory)
\`\`\`

- **Golden rule:** Authorized test mein hamesha passive recon se start karo taaki minimal footprint ke saath accurate scope map ban sake.`,
    english: `**Reconnaissance** maps an organization's exposed digital footprint before deeper security evaluation begins.

- **Passive Recon:** Collects publicly available information without sending packets directly to target systems (e.g., WHOIS, DNS records, job postings, certificate transparency logs).
- **Active Recon:** Interacts directly with target hosts (e.g., authorized port scanning, HTTP inspection). Higher accuracy, but visible in target logs and IDS/WAF alerts.

- **Best practice:** Start with passive recon to understand scope cleanly, and verify explicit written authorization before any active probes.`,
  },
  {
    id: 'google-dorking',
    track: 'ethical-hacking',
    title: 'Google Dorking & GHDB',
    keywords: ['google dorking', 'dork', 'ghdb', 'site:', 'filetype:', 'inurl:', 'intitle:', 'intext:', 'operators'],
    hinglish: `**Google Dorking** advanced search operators use karke public search index mein exact technical results find karne ki technique hai. Defenders isse check karte hain ki unki company ka koi sensitive PDF ya staging page galti se Google par index toh nahi ho gaya!

### Useful Search Operators
\`\`\`text
site:example.com filetype:pdf           # Indexed PDFs on one domain
site:example.com inurl:admin            # URLs containing "admin"
intitle:"index of" "backup"             # Public directory listing awareness
site:example.com intext:"powered by"    # Tech-stack mentions in public pages
\`\`\`

- **GHDB (Google Hacking Database):** Exploit-DB par maintained public collection hai jo defenders apne domains self-audit karne ke liye use karte hain.
- **Fix for site owners:** \`robots.txt\` akela security control nahi hai — private files par proper authentication aur \`X-Robots-Tag: noindex\` lagao.`,
    english: `**Google Dorking** combines advanced search operators to surface precisely indexed public pages. Security teams routinely use it to catch accidentally exposed documents, staging portals, or directory listings on their **own** domains.

### Core Search Operators
\`\`\`text
site:example.com filetype:pdf      # Public PDF files on a domain
site:example.com inurl:login       # URLs matching a specific path keyword
intitle:"index of"                 # Detect open directory listings
site:example.com -www              # Surface indexed subdomains
\`\`\`

- **GHDB:** The *Google Hacking Database* catalogs query patterns useful for defensive asset audits.
- **Remediation:** Never rely solely on \`robots.txt\` to hide sensitive files — enforce authentication and remove private artifacts from public web roots.`,
  },
  {
    id: 'whois-dns-recon',
    track: 'ethical-hacking',
    title: 'WHOIS & DNS Recon (dig, nslookup, host)',
    keywords: ['whois', 'dns recon', 'dig', 'nslookup', 'host', 'mx', 'txt', 'cname', 'aaaa', 'spf', 'dmarc'],
    hinglish: `**WHOIS** aur **DNS lookup** domain ke public ownership aur mail/server records check karne ke clean passive techniques hain.

### Key DNS Record Types
- **A / AAAA:** Domain → IPv4 / IPv6 address
- **CNAME:** Alias pointing to another domain
- **NS:** Authoritative name servers
- **MX:** Mail servers (email routing)
- **TXT:** Verification, **SPF/DKIM/DMARC** anti-spoofing records

\`\`\`bash
whois example.com
dig example.com A +short
dig example.com MX +short
dig example.com TXT +short
nslookup -type=NS example.com
host -t AAAA example.com
\`\`\`

- **Defensive tip:** TXT records mein SPF + DMARC configure karna email spoofing/phishing protection ke liye essential hai.`,
    english: `**WHOIS** reveals public domain registration metadata (registrar, nameservers, expiry dates), while **DNS tools** inspect how domains route web and email traffic.

### Common DNS Records & Queries
\`\`\`bash
whois example.com                 # Registrar & expiry info
dig example.com A +short          # IPv4 mapping
dig example.com AAAA +short       # IPv6 mapping
dig example.com CNAME +short      # Canonical alias
dig example.com MX +short         # Mail exchange servers
dig example.com TXT +short        # SPF / DMARC / verification tags
nslookup -type=NS example.com     # Authoritative nameservers
host example.com                  # Quick summary lookup
\`\`\`

- **Defensive takeaway:** Audit MX and TXT records regularly to ensure SPF, DKIM, and DMARC policies protect against email spoofing.`,
  },
  {
    id: 'social-media-osint',
    track: 'ethical-hacking',
    title: 'Social Media Recon & OSINT Awareness',
    keywords: ['social media recon', 'osint', 'sherlock', 'linkedin recon', 'username lookup'],
    hinglish: `**OSINT (Open Source Intelligence)** publicly shared data se insights nikalne ki practice hai — bina koi account hack kiye.

- **Public tech-stack clues:** Companies ki LinkedIn job postings aksar unke exact tools bata deti hain (e.g., AWS, Django, PostgreSQL).
- **Username correlation:** Open-source utilities like **Sherlock** dikhati hain ki ek username kin public platforms par exist karta hai (defenders apna brand/digital footprint audit karne ke liye use karte hain).

\`\`\`bash
# Audit your own public username footprint in Python/CLI
sherlock my_public_handle
\`\`\`

- **Privacy takeaway:** Personal profiles private rakho, alag-alag platforms par unique emails/handles use karo, aur ID badges ya internal dashboards ki photos kabhi online post mat karo.`,
    english: `**OSINT (Open Source Intelligence)** evaluates publicly available data — such as LinkedIn job postings, GitHub repos, and public social handles — to assess an organization's or individual's exposed footprint.

### Defensive Awareness
- Job descriptions often inadvertently reveal internal tech stacks and cloud providers.
- Tools like **Sherlock** help individuals and companies audit where a public username appears across platforms.

\`\`\`bash
# Self-audit your own public handle footprint
sherlock your_public_username
\`\`\`

- **Best practice:** Avoid posting screenshots of internal dashboards or ID cards, and review public repository commit history for accidental secrets.`,
  },
  {
    id: 'tech-fingerprinting',
    track: 'ethical-hacking',
    title: 'Identifying Website Technologies',
    keywords: ['wappalyzer', 'builtwith', 'whatweb', 'website technologies', 'fingerprinting', 'cms detection'],
    hinglish: `Website kis CMS, framework, ya server par bani hai, yeh HTTP headers aur page clues se pata chalta hai.

- **Browser Extensions:** **Wappalyzer** aur **BuiltWith** passive browsing se stack identify kar dete hain.
- **CLI Tool:** **whatweb** quick summary deta hai authorized lab targets ke liye.

\`\`\`bash
# Inspect your own website or authorized lab server
whatweb https://example.com
curl -I https://example.com    # Check HTTP response headers
\`\`\`

- **Hardening tip:** Server banners like \`X-Powered-By\` ya exact PHP/Apache version numbers production headers se remove karo so attackers easily version-specific issues target na kar sakein.`,
    english: `Detecting a website's CMS, framework, and server software helps defenders track patch status and remove unnecessary version disclosures.

- **Tools:** **Wappalyzer**, **BuiltWith**, and CLI utilities like **whatweb**.

\`\`\`bash
whatweb https://your-lab-site.local
curl -I https://your-lab-site.local
\`\`\`

- **Defensive hardening:** Disable verbose version headers (e.g., \`ServerTokens Prod\`, remove \`X-Powered-By\`) to reduce easy fingerprinting.`,
  },
  {
    id: 'subdomain-enum',
    track: 'ethical-hacking',
    title: 'Subdomain Enumeration Concepts',
    keywords: ['subdomain', 'subdomain enumeration', 'subfinder', 'attack surface management'],
    hinglish: `Companies ke paas sirf \`example.com\` nahi hota — \`staging.example.com\`, \`api.example.com\`, aur \`dev.example.com\` jaise subdomains bhi hote hain. Old forgotten staging subdomains aksar unpatched hote hain.

\`\`\`bash
# Passive subdomain discovery on your own authorized domain
subfinder -d example.com -silent
\`\`\`

- **Defense & hygiene:** Security teams **Asset Inventory** maintain karti hain, unused DNS CNAME records delete karti hain (**Subdomain Takeover** rokne ke liye), aur internal dev environments ko VPN ke peeche rakhti hain.`,
    english: `Organizations often forget legacy subdomains (like \`dev.\`, \`beta.\`, or \`old-api.\`), creating blind spots in their attack surface.

\`\`\`bash
# Passive discovery for authorized scope validation
subfinder -d example.com -silent
\`\`\`

- **Defensive takeaway:** Maintain an accurate DNS inventory, protect staging apps behind VPN/SSO, and clean up dangling CNAME records to prevent **subdomain takeover**.`,
  },
  {
    id: 'waf-detection',
    track: 'ethical-hacking',
    title: 'Identifying Target WAF (wafw00f)',
    keywords: ['wafw00f', 'identifying waf', 'cloudflare', 'cloudfront', 'akamai', 'detect waf'],
    hinglish: `**WAF (Web Application Firewall)** jaise Cloudflare, AWS CloudFront/WAF, ya Akamai HTTP requests ko inspect karke suspicious traffic filter karte hain.

\`\`\`bash
# Verify your own domain's WAF protection is active
wafw00f https://your-domain.example
\`\`\`

- **Why defenders check it:** Deployment ke baad confirm karna ki WAF properly origin server ke aage laga hai, aur origin IP directly public expose nahi ho raha hai.`,
    english: `A **Web Application Firewall (WAF)** such as Cloudflare, AWS WAF, or Akamai inspects Layer 7 HTTP/HTTPS traffic before it reaches your application server.

\`\`\`bash
# Verify WAF presence on your authorized site
wafw00f https://your-domain.example
\`\`\`

- **Defensive check:** Always confirm your origin server restricts direct inbound traffic so attackers cannot bypass your WAF.`,
  },
  {
    id: 'directory-bruteforcing',
    track: 'ethical-hacking',
    title: 'Directory Auditing Concepts (gobuster & feroxbuster)',
    keywords: ['gobuster', 'feroxbuster', 'directory bruteforcing', 'wordlist', 'hidden directories', 'content discovery'],
    hinglish: `Websites par kabhi-kabhi unlinked paths (\`/backup\`, \`/dev\`, \`/admin-old\`) galti se server par chhoot jaate hain. Authorized testers **gobuster** ya **feroxbuster** se apni hi web apps audit karte hain.

\`\`\`bash
# Authorized lab example (local test server only)
gobuster dir -u http://127.0.0.1:8080 -w common.txt
feroxbuster -u http://127.0.0.1:8080 -w common.txt
\`\`\`

- **Developer fix:** Sensitive routes ko obscurity ke bharose mat chhodo — strict authentication, role checks (RBAC), rate limiting, aur CI/CD cleanup use karo taaki backup ZIPs public folder mein kabhi deploy na hon.`,
    english: `Unlinked admin panels, old staging folders, or forgotten backup archives often remain accessible if developers rely on "security by obscurity." Tools like **gobuster** and **feroxbuster** check for exposed paths during authorized audits.

\`\`\`bash
# Run strictly against your own local test server or authorized scope
gobuster dir -u http://127.0.0.1:8080 -w common.txt
feroxbuster -u http://127.0.0.1:8080 -w common.txt
\`\`\`

- **Remediation:** Enforce authentication/RBAC on every sensitive endpoint, remove backup archives from web roots, and configure rate limiting.`,
  },
  {
    id: 'vulnerability-scanning',
    track: 'ethical-hacking',
    title: 'Vulnerability Scanning & Nessus',
    keywords: ['vulnerability scanning', 'nessus', 'authenticated scan', 'unauthenticated scan', 'internal scan', 'external scan'],
    hinglish: `**Vulnerability Scanners** (like **Nessus**) known CVEs, weak configurations, aur missing patches ko systematically detect karte hain.

### Scan Types
- **External vs Internal:** Internet-facing view vs corporate LAN/insider view.
- **Unauthenticated vs Authenticated:** Credentials bina sirf bahar se dikhne wale issues; authenticated scan OS ke andar installed packages aur patch levels ko deeply check karta hai (zyada accurate, kam false positives).

- **Best practice:** Scan findings ko blind forward mat karo — severity (CVSS) + real business impact verify karke patch timeline banao.`,
    english: `Automated vulnerability scanners such as **Nessus** inspect systems for missing patches, weak TLS settings, default credentials, and known CVEs.

### Key Distinctions
- **External vs Internal:** Measures internet exposure versus internal network/lateral risk.
- **Authenticated vs Unauthenticated:** Authenticated scans log in with read-only credentials to accurately audit installed software and OS patches, yielding far fewer false positives.

- **Interview takeaway:** Vulnerability scanning identifies *known* issues; manual verification and secure architecture reviews catch business-logic flaws.`,
  },
  {
    id: 'finding-exploits',
    track: 'ethical-hacking',
    title: 'Researching CVEs & Advisories (searchsploit / Exploit-DB)',
    keywords: ['finding exploits', 'cve', 'exploit-db', 'searchsploit', 'rapid7', 'poc', 'advisory'],
    hinglish: `Jab scan mein koi outdated software version mile, defenders **CVE (Common Vulnerabilities and Exposures)** database check karte hain patch urgency samajhne ke liye.

- **Reputable Sources:** NVD, **Exploit-DB**, vendor advisories (Rapid7/Microsoft/Apache), aur offline CLI reference **searchsploit**.

\`\`\`bash
# Offline defensive lookup in Kali Linux
searchsploit apache 2.4
searchsploit -x <id>   # Inspect advisory metadata safely
\`\`\`

- **Safety rule:** Kabhi bhi random GitHub PoC script bina read kiye apne machine par run mat karo — usmein malware ho sakta hai. Production mein priority hamesha **vendor patch + compensating control** hoti hai.`,
    english: `When auditing reveals outdated software, defenders cross-reference **CVE identifiers** against advisory databases (NVD, vendor bulletins, Exploit-DB, Rapid7) to assess severity and locate official patches.

\`\`\`bash
# Search offline CVE/advisory references inside your Kali VM
searchsploit apache 2.4
\`\`\`

- **Safety note:** Never execute untrusted public PoC scripts without reviewing every line inside an isolated sandbox. Use advisories to prioritize patching and verify vendor remediation notes.`,
  },
  {
    id: 'reverse-vs-bind-shell',
    track: 'ethical-hacking',
    title: 'Reverse Shell vs Bind Shell (Architecture & Defense)',
    keywords: ['reverse shell', 'bind shell', 'staged', 'stageless', 'netcat listener', 'egress filtering', 'shell'],
    hinglish: `Yeh interview ka classic conceptual question hai — sirf **connection ki direction** ka farq hai:

- **Bind Shell:** Target machine ek port open karke wait karti hai, aur client bahar se *connect karta hai*. Inbound firewall rules ise easily block kar dete hain.
- **Reverse Shell:** Target machine khud bahar ke listener ki taraf *outbound connection* initiate karti hai. Default firewalls outbound traffic allow karte hain, isliye risk zyada hota hai.
- **Staged vs Stageless:** *Stageless* ek single self-contained binary hota hai; *Staged* pehle ek chhota loader run karta hai jo baaki code baad mein fetch karta hai.

\`\`\`text
Bind Shell:     [Reviewer]  ---> inbound --->  [Target opens port] (Blocked by inbound FW)
Reverse Shell:  [Listener]  <--- outbound <--- [Target initiates]  (Caught by egress FW)
\`\`\`

### Defenders kaise protect karte hain?
- Strict **egress firewall filtering** (only required outbound ports allowed).
- Endpoint Detection & Response (**EDR**) alerts for unexpected shell child processes.
- Network segmentation aur application sandboxing (least privilege).`,
    english: `This classic architecture question comes down to **who initiates the network connection**:

- **Bind Shell:** The target host opens a listening port and waits for an incoming connection. Standard inbound firewalls generally block this.
- **Reverse Shell:** The target host initiates an *outbound* connection toward an external listener. Because many networks allow permissive outbound traffic, defenders treat unexpected outbound shells as a high-severity indicator.
- **Staged vs Stageless:** *Stageless* bundles everything into one self-contained artifact; *Staged* splits execution into a tiny initial loader followed by a larger secondary stage.

\`\`\`text
Bind Shell:     [Client]    --- inbound --->   [Host Listener]
Reverse Shell:  [Listener]  <--- outbound ---  [Host Initiates]
\`\`\`

### Key Defensive Mitigations
- Enforce strict **egress filtering** (block arbitrary outbound ports/IPs).
- Monitor process trees with **EDR** for web/app services spawning unexpected shells.
- Run applications with **least-privilege** service accounts inside containers.`,
  },

  // =========================================================================
  // TRACK C — EXPANDED 10-MODULE CURRICULUM
  // =========================================================================
  {
    id: 'module-1-roadmap',
    track: 'curriculum',
    title: 'Module 1: Cybersecurity Intro, Languages & Career Roadmap',
    keywords: ['roadmap', 'career roadmap', 'script kiddie', 'programming languages', 'best language', 'introduction to cybersecurity', 'self learning'],
    hinglish: `**Cybersecurity** ka goal data, systems, aur users ko unauthorized access ya outage se bachana hai.

### Top Languages to Learn
- **Python:** Automation, log parsing, tooling
- **Bash:** Linux servers & daily CLI workflows
- **JavaScript & SQL:** Web security (XSS/SQLi understanding & fixing)
- **C / C++:** Deep memory safety & OS internals

### Avoiding "Script Kiddie" Habits
Random tools copy-paste karne se career nahi banta. **Fundamentals samjho** — HTTP, Linux, Networking, aur coding.

\`\`\`text
Step 1: Networking + Linux CLI (4–6 weeks)
Step 2: Python + Web Basics (HTTP, SQL, JS)
Step 3: Authorized Labs (TryHackMe, OverTheWire, PortSwigger Academy)
Step 4: Build portfolio projects & clear beginner cert (e.g., Security+)
\`\`\``,
    english: `**Cybersecurity** protects systems, networks, and user data from theft, disruption, and misuse.

### Core Languages & Order
- **Python** for scripting/automation, **Bash** for Linux ops, **JavaScript & SQL** for web/API security, and **C/C++** for low-level fundamentals.

### Moving Beyond "Script Kiddie" Habits
A real engineer understands *why* a tool works and *how* to fix the root cause — never just pressing Enter on borrowed scripts.

\`\`\`text
1. Networking & Linux fundamentals
2. Web apps, HTTP, SQL, and Python scripting
3. Hands-on legal labs (OverTheWire, PortSwigger Web Security Academy)
4. Document write-ups & defensive projects on GitHub
\`\`\``,
  },
  {
    id: 'module-2-networking-termux',
    track: 'curriculum',
    title: 'Module 2: Routers, DNS Resolution & Termux Lab Basics',
    keywords: ['router', 'how routers work', 'dns resolution', 'termux', 'mobile scanning', 'android terminal'],
    hinglish: `**Router** alag-alag networks (jaise aapka ghar ka LAN aur Internet) ke beech traffic direct karta hai — bilkul highway traffic junction ki tarah. **DNS resolution** step-by-step domain ko IP mein convert karta hai (Browser cache → OS cache → Recursive Resolver → Root → TLD → Authoritative NS).

### Safe Termux Learning on Android
\`\`\`bash
pkg update && pkg upgrade -y
pkg install openssh python curl dnsutils -y
curl -I https://example.com      # Inspect HTTP headers safely
dig example.com +short           # Practice DNS lookups
\`\`\`

- **Note:** Termux sirf networking basics, scripting, aur apne authorized lab tests seekhne ke liye best hai.`,
    english: `**Routers** forward packets between distinct IP networks (such as your home LAN and your ISP's WAN). **DNS resolution** follows a hierarchy: local cache → recursive resolver → Root server → TLD server → Authoritative nameserver.

### Safe Termux Setup (Android Learning)
\`\`\`bash
pkg update && pkg upgrade -y
pkg install openssh python curl dnsutils -y
dig example.com +short
curl -I https://example.com
\`\`\``,
  },
  {
    id: 'module-3-linux-cli',
    track: 'curriculum',
    title: 'Module 3: Linux Server, Package Managers & BlackArch/Lab Setup',
    keywords: ['linux', 'apt', 'pacman', 'blackarch', 'package manager', 'linux server', 'configure server'],
    hinglish: `**Package Managers** software safely install aur update karte hain bina random untrusted websites se download kiye.

- **Debian / Ubuntu / Kali:** \`apt\`
- **Arch / BlackArch:** \`pacman\` (BlackArch Arch Linux ke upar optional security repository add karta hai — advanced learners ke liye best hai; beginners ke liye Kali VM simpler hai).

\`\`\`bash
# Debian / Ubuntu / Kali
sudo apt update && sudo apt install -y ufw fail2ban

# Arch / BlackArch
sudo pacman -Syu ufw
\`\`\`

- **Server hardening rule:** Unused services band rakho, SSH key login enable karo, aur automatic security updates on rakho.`,
    english: `**Package Managers** install verified software and security patches from signed repositories:
- **\`apt\`** on Debian, Ubuntu, and Kali Linux.
- **\`pacman\`** on Arch Linux and **BlackArch** (a lightweight Arch-based repository preferred by experienced Linux users; beginners usually start with Kali in VirtualBox).

\`\`\`bash
# Ubuntu / Debian / Kali server basics
sudo apt update && sudo apt install -y ufw fail2ban

# Arch / BlackArch
sudo pacman -Syu ufw
\`\`\``,
  },
  {
    id: 'module-4-web-apache-drupal',
    track: 'curriculum',
    title: 'Module 4: HTTP Lifecycle, Apache, WAF & Drupal Hardening',
    keywords: ['http lifecycle', 'status codes', 'apache', 'bug hunting', 'drupal', 'web technologies', 'headers'],
    hinglish: `Har website **HTTP Request → Server Processing → HTTP Response** cycle par chalti hai.
- **Methods:** \`GET\` (read), \`POST\` (create), \`PUT\` (update), \`DELETE\` (remove).
- **Status Codes:** \`200\` OK, \`301/302\` Redirect, \`401\` Unauthorized, \`403\` Forbidden, \`404\` Not Found, \`500\` Server Error.

### Securing Apache & Drupal CMS
\`\`\`apache
# Hide Apache version banner in security.conf
ServerTokens Prod
ServerSignature Off
Header always set X-Content-Type-Options "nosniff"
\`\`\`

- **Drupal / CMS checklist:** Core & contributed modules weekly update karo, admin login ke liye MFA rakho, unused plugins uninstall karo, aur WAF (e.g. Cloudflare) ke peeche host karo.`,
    english: `Web applications communicate via the **HTTP Request/Response lifecycle**:
- **Methods:** \`GET\`, \`POST\`, \`PUT\`, \`PATCH\`, \`DELETE\`.
- **Key status codes:** \`200\` OK, \`301\` Redirect, \`401\` Unauthenticated, \`403\` Forbidden, \`404\` Not Found, \`500\` Server Error.

### Apache & Drupal Hardening
\`\`\`apache
ServerTokens Prod
ServerSignature Off
Header always set X-Content-Type-Options "nosniff"
\`\`\`
- Keep Drupal core/modules patched, enforce strong MFA on admin roles, disable unused themes/modules, and place a WAF in front of public traffic.`,
  },
  {
    id: 'module-5-sqli-xss-cms-api',
    track: 'curriculum',
    title: 'Module 5: SQLi, XSS, CMS Auditing & API Protocols (Defensive)',
    keywords: ['sqli', 'sql injection', 'xss', 'cross site scripting', 'wordpress', 'prestashop', 'api protocols', 'rest', 'graphql', 'soap'],
    hinglish: `Yeh dono web security ke top concepts hain — inhe samajhna aur **fix karna** har developer ko aana chahiye:

- **SQL Injection (SQLi):** Jab user input ko seedha SQL string mein concatenate kiya jaata hai, data aur query mix ho jaate hain. **Fix:** Hamesha **parameterized queries / prepared statements** use karo.
- **Cross-Site Scripting (XSS):** Untrusted text ko bina encode kiye HTML mein render karne se unwanted script execute hone ka risk. **Fix:** Framework auto-escaping (React JSX), strict output encoding, aur **Content-Security-Policy (CSP)**.
- **WordPress & PrestaShop Audit:** Core/plugins update rakho, admin username unique rakho, MFA enable karo, file permissions tight rakho.
- **API Protocols:** **REST** (JSON/HTTP), **GraphQL** (flexible queries — query depth limits lagao), **SOAP** (strict XML contracts).

\`\`\`sql
-- SAFE: Parameterized query (never concatenate raw user strings!)
SELECT id, name FROM users WHERE email = $1;
\`\`\``,
    english: `Understanding vulnerability root causes helps engineers write secure code from day one:

- **SQL Injection (SQLi):** Occurs when untrusted input is concatenated directly into SQL statements. **Fix:** Always use **parameterized queries** (prepared statements) or safe ORMs.
- **Cross-Site Scripting (XSS):** Occurs when untrusted input is rendered as executable HTML/JS. **Fix:** Rely on safe output encoding (e.g., React JSX), avoid raw HTML sinks, and deploy a **Content-Security-Policy (CSP)**.
- **WordPress & PrestaShop checklist:** Timely updates, MFA, least-privilege DB users, removing abandoned plugins, and daily off-site backups.
- **APIs (REST, GraphQL, SOAP):** Enforce auth + authorization on every endpoint, validate schemas, and limit GraphQL query depth/complexity.

\`\`\`sql
-- SAFE: Parameterized query keeps data separate from SQL syntax
SELECT id, name FROM users WHERE email = $1;
\`\`\``,
  },
  {
    id: 'module-6-mobile-iot',
    track: 'curriculum',
    title: 'Module 6: Mobile, IoT/CCTV, Ngrok & Kali NetHunter Awareness',
    keywords: ['iot', 'cctv', 'mobile security', 'phone hacked', 'phone compromised', 'ngrok', 'nethunter', 'kali nethunter'],
    hinglish: `**IoT & CCTV Devices** aksar default admin passwords aur unpatched firmware ke saath ship hote hain — isliye unhe alag Guest/IoT VLAN par rakho aur firmware update karo.

### Phone Compromise ke Signs & Defense
- Sudden overheating, unusual battery drain, unknown apps, ya unexplained data spikes.
- **Protection:** Play Protect on rakho, unknown APK sideloading avoid karo, OS security patches lagao, aur suspicious permissions revoke karo.
- **Ngrok & Kali NetHunter:** Developers localhost webhooks test karne ke liye **Ngrok** (local tunneling) use karte hain — sensitive apps bina auth expose mat karo. **NetHunter** authorized mobile security research platform hai.`,
    english: `**IoT & CCTV risks** typically stem from default passwords, outdated firmware, and exposed remote-admin ports. Isolate IoT hardware on a dedicated VLAN and disable UPnP.

### Mobile Security Checklist
- Watch for sudden battery drain, overheating, unknown installed apps, or unexpected data usage.
- Keep OS updates current, install apps only from verified stores, and audit camera/microphone/accessibility permissions regularly.
- **Ngrok** creates temporary local tunnels for developer webhook testing (always add authentication); **Kali NetHunter** is an Android platform built for authorized mobile security testing.`,
  },
  {
    id: 'module-7-threats-owasp-zap',
    track: 'curriculum',
    title: 'Module 7: Password Security, Steganography, OWASP ZAP & Scam Awareness',
    keywords: ['password theft', 'phishing', 'mfa', 'steganography', 'user-agent', 'owasp zap', 'zap', 'scam awareness', 'social engineering'],
    hinglish: `**Password Theft** mostly 3 wajah se hoti hai: phishing links, weak/reused passwords, aur old data breaches. **Defense:** Unique passwords (Password Manager) + **MFA / Passkeys**!

- **Steganography:** Secret message ko image/audio file ke pixels ya metadata ke andar chhupane ka concept (encryption se alag: encryption readable text ko scramble karta hai, steganography uski *existence* hide karta hai).
- **User-Agent Header:** HTTP header jo server ko browser/OS type batata hai — security ke liye kabhi bhi sirf User-Agent par trust mat karo.
- **OWASP ZAP:** Free, open-source proxy/scanner apni web apps ko authorized lab mein test karne ke liye.
- **Scam awareness:** Unsolicited "free cracked software", urgent OTP calls, aur fake login popups hamesha social engineering signs hote hain.`,
    english: `**Password theft** usually comes from phishing, password reuse across breaches, or weak credentials. The strongest everyday defense is a **password manager + phishing-resistant MFA (Passkeys/TOTP)**.

- **Steganography:** Conceals data inside ordinary carrier files (like images or audio) — unlike encryption, which scrambles content without hiding that a message exists.
- **User-Agent:** An easily spoofable HTTP header describing the client; never use it as a security control.
- **OWASP ZAP:** Open-source web testing tool for inspecting and auditing your own applications.
- **Social engineering:** Stay alert to urgent OTP requests, cracked-software downloads, and spoofed login pages.`,
  },
  {
    id: 'module-8-dfir-career',
    track: 'curriculum',
    title: 'Module 8: Digital Forensics (DFIR), Identity Theft & Career Tips',
    keywords: ['dfir', 'digital forensics', 'incident response', 'identity theft', 'api testing', 'cybersecurity jobs', 'resume'],
    hinglish: `**DFIR (Digital Forensics & Incident Response)** crime/incident ke baad digital evidence (logs, disk images, memory dumps) preserve karke samajhta hai ki kya hua aur recover kaise karein.

### Identity Theft Defense
- Credit/SIM alerts enable rakho, OTP kabhi share mat karo, aur Aadhaar/PAN scans unnecessary portals par upload mat karo.

### Why Candidates Miss Cybersecurity Jobs (and Fixes)
- **Mistake:** Sirf certificates collect karna bina hands-on proof ke.
- **Fix:** 3–4 documented GitHub labs (log analyzer, mini SIEM rule set, secure REST API testing report) + clean 1-page resume showcasing real troubleshooting.`,
    english: `**Digital Forensics & Incident Response (DFIR)** preserves and analyzes evidence (logs, memory, disk artifacts) to determine root cause, contain damage, and support recovery.

### Career & Resume Tips
- Many beginners miss interviews because their resumes list tool names without demonstrating fundamentals or real projects.
- Stand out with a concise portfolio: log-analysis scripts, documented home-lab write-ups, API testing checklists (Postman/OWASP API Top 10), and clear incident-report writing.
- **Identity theft protection:** Lock down email first with MFA, restrict PII sharing, and monitor account login alerts.`,
  },
  {
    id: 'module-9-privacy-tor-ai',
    track: 'curriculum',
    title: 'Module 9: Privacy, Tor, Spyware Awareness & AI in Cybersecurity',
    keywords: ['privacy', 'anonymity', 'tor', 'onion routing', 'pegasus', 'spyware', 'ai jobs', 'beginner mistakes'],
    hinglish: `**Tor Browser** **onion routing** use karta hai: aapka traffic multiple encrypted layers mein wrap hokar 3 random relays (Guard → Middle → Exit) se jaata hai, jisse koi ek relay source aur destination dono ek saath nahi dekh sakta.

- **Spyware Awareness (e.g. Pegasus):** Zero-click commercial spyware targeted devices ko quietly compromise kar sakti hai — isi high risk ki wajah se democracies aur courts iske misuse par strict regulations/bans lagate hain. Protection: **Lockdown Mode** (iOS), instant OS patches, aur suspicious links avoid karna.
- **AI's Impact on Cybersecurity Jobs:** AI repetitive log sorting fast karega, par human judgment, architecture reviews, aur incident response ki demand **aur badhegi**.
- **Top Beginner Mistakes:** Networking skip karna, bina basics ke paid tools kharidna, aur bina permission practice karna.`,
    english: `**Tor** uses **onion routing**, encrypting traffic in nested layers across three relays (Guard → Middle → Exit) so no single node learns both the user's origin IP and destination simultaneously.

- **Spyware Awareness (e.g., Pegasus):** Advanced commercial spyware can silently target high-risk individuals, prompting international scrutiny and legal restrictions. Defense relies on timely OS security updates and hardened modes (e.g., iOS Lockdown Mode).
- **AI & Jobs:** AI accelerates triage and pattern matching, while human defenders remain essential for architectural decisions, complex investigations, and governance.
- **Common beginner pitfalls:** Skipping networking fundamentals, relying only on automated tools, and practicing outside authorized environments.`,
  },
  {
    id: 'module-10-tools-11-skills',
    track: 'curriculum',
    title: 'Module 10: Essential Tools, Free Resources & 11 Core Skills',
    keywords: ['11 skills', 'core skills', 'learning resources', 'hardware devices', 'free resources', 'top tools', 'kali tools'],
    hinglish: `### Top Authorized Learning Resources (100% Free)
- **PortSwigger Web Security Academy** (best web security labs)
- **TryHackMe** (beginner-friendly guided paths)
- **OverTheWire: Bandit** (Linux CLI mastery)
- **OWASP Top 10** & **HackTheBox Academy**

### Industry-Standard Tools (Categories)
- **Network:** Wireshark, Nmap
- **Web Auditing:** Burp Suite Community, OWASP ZAP
- **OSINT / Recon:** WHOIS, dig, subfinder
- **Lab Hypervisor:** VirtualBox

### Top 11 Core Ethical Hacking Skills
1. Networking & TCP/IP  2. Linux CLI  3. Python/Bash scripting  4. Web tech (HTTP/JS)  5. SQL & Databases  6. Recon & OSINT  7. Vulnerability assessment  8. Cryptography basics  9. Cloud & Containers  10. Defensive mindset & remediation  11. Clear technical report writing.

*(Awareness note: Hardware testing tools exist strictly for authorized enterprise physical/wireless audits — never buy or use them outside written-permission labs.)*`,
    english: `### Best Free Learning Platforms
- **PortSwigger Web Security Academy**, **TryHackMe**, **OverTheWire (Bandit)**, and **OWASP Top 10** documentation.

### Core Tool Categories (Authorized Labs)
- **Networking:** Wireshark, Nmap
- **Web Testing:** Burp Suite Community, OWASP ZAP
- **Virtualization:** VirtualBox / VMware

### The 11 Core Skills to Master
1. Networking & TCP/IP · 2. Linux & CLI fluency · 3. Scripting (Python/Bash) · 4. Web fundamentals (HTTP/HTML/JS) · 5. SQL & DB design · 6. Structured reconnaissance · 7. Vulnerability analysis · 8. Cryptography & TLS · 9. Cloud/Container security · 10. Defensive remediation · 11. Clear technical writing & reporting.`,
  },
];

export function matchCyberKnowledge(
  query: string,
  mode: 'hinglish' | 'english'
): { title: string; answer: string } | null {
  const normalized = query.toLowerCase().trim();
  if (!normalized) return null;

  // Combined cheatsheet support for quick-action pill queries
  if (normalized.includes('nmap') && normalized.includes('wireshark')) {
    const nmap = CYBER_KNOWLEDGE_BASE.find((e) => e.id === 'nmap');
    const ws = CYBER_KNOWLEDGE_BASE.find((e) => e.id === 'wireshark');
    if (nmap && ws) {
      return {
        title: 'Nmap & Wireshark Cheatsheet',
        answer:
          mode === 'hinglish'
            ? `${nmap.hinglish}\n\n---\n\n${ws.hinglish}`
            : `${nmap.english}\n\n---\n\n${ws.english}`,
      };
    }
  }

  let bestScore = 0;
  let bestEntry: CyberTopicEntry | null = null;

  for (const entry of CYBER_KNOWLEDGE_BASE) {
    let score = 0;

    // Strong boost for exact multi-word keyword hits
    for (const kw of entry.keywords) {
      const k = kw.toLowerCase();
      if (normalized.includes(k)) {
        score += k.includes(' ') ? 8 : 4;
      }
    }

    // Moderate boost for title words matched in query
    const titleTokens = entry.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 3);

    for (const token of titleTokens) {
      if (normalized.includes(token)) {
        score += 1.5;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (!bestEntry || bestScore < 3.5) {
    return null;
  }

  return {
    title: bestEntry.title,
    answer: mode === 'hinglish' ? bestEntry.hinglish : bestEntry.english,
  };
}
