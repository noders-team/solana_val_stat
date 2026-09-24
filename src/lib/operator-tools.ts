export type OperatorTool = {
  name: string;
  maker: string;
  purpose: string;
  description: string;
  source: string;
  kind?: "Reference";
};

export type OperatorToolGroup = {
  id: string;
  title: string;
  description: string;
  tools: OperatorTool[];
};

// Product descriptions are deliberately version-agnostic. Flags and hardware
// recommendations should be checked against each project's current release.
export const operatorToolGroups: OperatorToolGroup[] = [
  {
    id: "deployment",
    title: "Deploy & configure",
    description: "Bootstrap a node and keep its configuration reproducible.",
    tools: [
      { name: "SLV", maker: "Validators DAO", purpose: "Node lifecycle", description: "CLI and Ansible playbooks for deploying and operating validators, RPC nodes and Geyser services.", source: "https://github.com/ValidatorsDAO/slv" },
      { name: "sv-manager", maker: "Pointgroup Labs", purpose: "Ansible automation", description: "Community Ansible roles for validator setup, service management, upgrades and monitoring.", source: "https://github.com/pointgroup-labs/sv-manager" },
      { name: "Solana RPC playbook", maker: "sonicfromnewyoke", purpose: "Configuration example", description: "An operator's detailed RPC and Linux tuning notes. Review each setting for your client and hardware before reuse.", source: "https://github.com/sonicfromnewyoke/solana-rpc", kind: "Reference" },
    ],
  },
  {
    id: "continuity",
    title: "Failover & maintenance",
    description: "Plan handovers and recover when an active node disappears.",
    tools: [
      { name: "solana-validator-failover", maker: "SOL Strategies", purpose: "Planned handover", description: "Coordinates identity and tower transfer between active and standby validators during scheduled maintenance.", source: "https://github.com/SOL-Strategies/solana-validator-failover" },
      { name: "solana-validator-ha", maker: "SOL Strategies", purpose: "Automatic failover", description: "Gossip-based high-availability manager for active and passive validator nodes, with health checks and incident recordings.", source: "https://github.com/SOL-Strategies/solana-validator-ha" },
    ],
  },
  {
    id: "monitoring",
    title: "Monitor & diagnose",
    description: "See voting, slots and host health before issues become outages.",
    tools: [
      { name: "Solana Exporter", maker: "Asymmetric Research", purpose: "Validator metrics", description: "Prometheus metrics for votes, leader slots, rewards, balances and node health.", source: "https://github.com/asymmetric-research/solana-exporter" },
      { name: "Agave Watchtower", maker: "Anza", purpose: "Cluster health", description: "Checks RPC progress, blockhash availability and validator delinquency, with optional failure notifications.", source: "https://github.com/anza-xyz/agave" },
      { name: "Solana TVC", maker: "Stakely", purpose: "Vote performance", description: "Tracks a validator's TVC position and voting performance as the epoch advances.", source: "https://github.com/Stakely/solana-tvc" },
      { name: "Solana Monitoring", maker: "stakeconomy", purpose: "Monitoring stack", description: "Community scripts and dashboards for collecting validator and server metrics with Telegraf, InfluxDB and Grafana.", source: "https://github.com/stakeconomy/solanamonitoring" },
      { name: "Node Exporter", maker: "Prometheus", purpose: "Host metrics", description: "Exposes CPU, memory, disk and network statistics from a Linux validator server.", source: "https://github.com/prometheus/node_exporter" },
      { name: "Prometheus", maker: "Prometheus", purpose: "Metrics & alerts", description: "Collects exporter metrics over time and evaluates alert rules.", source: "https://github.com/prometheus/prometheus" },
      { name: "Grafana", maker: "Grafana Labs", purpose: "Dashboards", description: "Builds operational dashboards and alert views from Prometheus and other data sources.", source: "https://github.com/grafana/grafana" },
    ],
  },
  {
    id: "clients",
    title: "Validator clients",
    description: "Source code and documentation for the software running the validator.",
    tools: [
      { name: "Agave", maker: "Anza", purpose: "Validator & CLI", description: "Solana validator client and command-line tools for accounts, votes and cluster operations.", source: "https://github.com/anza-xyz/agave" },
      { name: "Jito-Solana", maker: "Jito Foundation", purpose: "Validator client", description: "Jito's open-source Solana validator client and its operator documentation.", source: "https://github.com/jito-foundation/jito-solana" },
      { name: "Firedancer", maker: "Jump Crypto", purpose: "Validator client", description: "Independent Solana validator implementation; the same codebase also builds Frankendancer.", source: "https://github.com/firedancer-io/firedancer" },
    ],
  },
  {
    id: "streaming",
    title: "Shreds & data streaming",
    description: "Infrastructure for low-latency shreds and RPC data feeds.",
    tools: [
      { name: "ShredStream Proxy", maker: "Jito Labs", purpose: "Shred delivery", description: "Receives shreds from Jito's network and forwards them to configured destinations.", source: "https://github.com/jito-labs/shredstream-proxy" },
      { name: "Yellowstone gRPC", maker: "Triton One", purpose: "Geyser gRPC", description: "Geyser plugin and clients for streaming Solana accounts, transactions, slots and blocks.", source: "https://github.com/rpcpool/yellowstone-grpc" },
      { name: "Richat", maker: "Lamports Dev", purpose: "Geyser fan-out", description: "Streaming server and tooling for Solana Geyser, Yellowstone gRPC and PubSub data.", source: "https://github.com/lamports-dev/richat" },
    ],
  },
  {
    id: "recovery",
    title: "Server recovery",
    description: "Protect configuration and other small critical files.",
    tools: [
      { name: "restic", maker: "restic", purpose: "Encrypted backups", description: "Creates encrypted, verifiable backups and supports recovery to a separate machine.", source: "https://github.com/restic/restic" },
    ],
  },
];
