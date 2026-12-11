import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const REPO_ROOT = path.resolve(__dirname, "..", "..");
const SCRIPT_PATH = path.join(
  REPO_ROOT,
  ".agents",
  "skills",
  "verify-laboratorio-de-algoritmos",
  "scripts",
  "lab-verify.sh"
);

function makeTempStateRoot(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "lab-verify-test-"));
}

function runVerify(
  args: readonly string[],
  stateRoot: string,
  extraEnv: Record<string, string> = {}
) {
  return spawnSync("bash", [SCRIPT_PATH, ...args], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: {
      ...process.env,
      LAB_VERIFY_STATE_ROOT: stateRoot,
      ...extraEnv,
    },
  });
}

function getHeadSha(): string {
  return execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  }).trim();
}

function getProcessPgid(pid: number): string {
  return execFileSync("ps", ["-o", "pgid=", "-p", String(pid)], {
    encoding: "utf8",
  }).trim();
}

function isProcessAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function startChildHttpServer(
  mode: "healthy" | "next-error" | "missing-home-identity"
): Promise<{ pid: number; port: number; stop: () => void }> {
  const serverScript = `
    const http = require("node:http");
    const mode = process.env.MOCK_MODE;
    const bodies = {
      "/": mode === "missing-home-identity"
        ? "<html><body><h1>Outra pagina</h1></body></html>"
        : "<html><body><h1>Laboratório de Algoritmos</h1><p>Entenda algoritmos vendo cada passo.</p></body></html>",
      "/trilhas": "<html><body><h1>Trilhas</h1></body></html>",
      "/trilhas/sorting": "<html><body><h1>Ordenação</h1></body></html>",
      "/aula/bubble-sort": "<html><body><h1>Bubble Sort</h1></body></html>",
      "/arena": mode === "next-error"
        ? "<html><body><div>NEXT_HTTP_ERROR_FALLBACK;404</div></body></html>"
        : "<html><body><h1>Arena</h1></body></html>",
      "/analise": "<html><body><h1>Análise</h1></body></html>",
      "/professores": "<html><body><h1>Monte um slide interativo</h1></body></html>",
      "/embed/bubble-sort": "<html><body><h2>Bubble Sort</h2></body></html>",
    };
    const server = http.createServer((req, res) => {
      const body = bodies[req.url] ?? "<html><body>ok</body></html>";
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(body);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      process.stdout.write(String(addr.port) + "\\n");
    });
    process.on("SIGTERM", () => server.close(() => process.exit(0)));
  `;

  const child = spawn(process.execPath, ["-e", serverScript], {
    env: { ...process.env, MOCK_MODE: mode },
    stdio: ["ignore", "pipe", "pipe"],
  });

  const port = await new Promise<number>((resolve, reject) => {
    let buf = "";
    const timeout = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("Timed out waiting for mock HTTP server port"));
    }, 5000);

    child.stdout.on("data", (chunk: Buffer) => {
      buf += chunk.toString("utf8");
      const line = buf.split("\n")[0]?.trim();
      if (line && /^\d+$/.test(line)) {
        clearTimeout(timeout);
        resolve(Number(line));
      }
    });

    child.on("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Mock HTTP server exited early with code ${String(code)}`));
    });
  });

  return {
    pid: child.pid!,
    port,
    stop: () => {
      try {
        child.kill("SIGKILL");
      } catch {
        // already exited
      }
    },
  };
}

test("lab-verify.sh does not use bash -c, source, or eval", () => {
  const source = fs.readFileSync(SCRIPT_PATH, "utf8");
  assert.equal(/\bbash\s+-c\b/.test(source), false, "must not use bash -c");
  assert.equal(/^\s*source\s+/m.test(source), false, "must not use source");
  assert.equal(/^\s*eval\s+/m.test(source), false, "must not use eval");
});

test("lab-verify.sh rejects invalid --run-id across all subcommands without touching files", () => {
  const stateRoot = makeTempStateRoot();
  const outsideSentinel = path.join(path.dirname(stateRoot), "escape-sentinel");
  try {
    const badIds = [
      "../escape",
      "foo/bar",
      "foo..bar",
      "bad id",
      "bad;id",
      "$(touch /tmp/nope)",
      ".hidden",
    ];
    const subcommands = ["start", "doctor", "cleanup", "check-evidence"] as const;

    for (const sub of subcommands) {
      for (const badId of badIds) {
        const res = runVerify([sub, "--run-id", badId], stateRoot);
        assert.notEqual(
          res.status,
          0,
          `${sub} must reject invalid --run-id '${badId}'`
        );
        assert.match(res.stderr, /Invalid --run-id/i);
      }
    }

    assert.equal(fs.existsSync(outsideSentinel), false);
    assert.deepEqual(fs.readdirSync(stateRoot), []);
  } finally {
    fs.rmSync(stateRoot, { recursive: true, force: true });
  }
});

test("lab-verify.sh validates --port strictly and prevents command injection", () => {
  const stateRoot = makeTempStateRoot();
  const pwnMarker = path.join(stateRoot, "pwned-by-port");
  try {
    const badPorts = [
      `3410; touch ${pwnMarker}`,
      `3410$(touch ${pwnMarker})`,
      "80",
      "70000",
      "03410",
      "abc",
    ];

    for (const badPort of badPorts) {
      const res = runVerify(
        ["start", "--run-id", "port-check", "--port", badPort],
        stateRoot
      );
      assert.notEqual(
        res.status,
        0,
        `start must reject invalid --port '${badPort}'`
      );
      assert.match(res.stderr, /Invalid --port/i);
    }

    assert.equal(
      fs.existsSync(pwnMarker),
      false,
      "injection payload in --port must never execute"
    );
  } finally {
    fs.rmSync(stateRoot, { recursive: true, force: true });
  }
});

test("lab-verify.sh parses state.env safely without executing embedded shell payloads", () => {
  const stateRoot = makeTempStateRoot();
  const pwnMarker = path.join(stateRoot, "pwned-by-state");
  const runId = "malicious-state";
  const runDir = path.join(stateRoot, runId);
  const evidenceDir = path.join(runDir, "evidence");
  fs.mkdirSync(evidenceDir, { recursive: true });

  fs.writeFileSync(
    path.join(runDir, "state.env"),
    [
      `RUN_ID=${runId}`,
      "PID=999999",
      "PGID=",
      "ISOLATED_PGID=0",
      "PORT=3499",
      `URL=http://127.0.0.1:3499; touch ${pwnMarker}`,
      `MODE=$(touch ${pwnMarker})`,
      `GIT_SHA=$(touch ${pwnMarker})`,
      `REPO_ROOT=${REPO_ROOT}`,
      `LOG_FILE=${path.join(runDir, "server.log")}`,
      `EVIDENCE_DIR=${evidenceDir}`,
    ].join("\n") + "\n",
    "utf8"
  );

  try {
    const doctorRes = runVerify(["doctor", "--run-id", runId], stateRoot);
    assert.notEqual(doctorRes.status, 0);
    assert.equal(
      fs.existsSync(pwnMarker),
      false,
      "doctor must never execute commands in state.env"
    );

    const cleanupRes = runVerify(["cleanup", "--run-id", runId], stateRoot);
    assert.equal(cleanupRes.status, 0, cleanupRes.stderr);
    assert.equal(
      fs.existsSync(pwnMarker),
      false,
      "cleanup must never execute commands in state.env"
    );
  } finally {
    fs.rmSync(stateRoot, { recursive: true, force: true });
  }
});

test("lab-verify.sh cleanup without setsid kills only the recorded process tree, keeps caller PGID alive, and preserves evidence", async () => {
  const stateRoot = makeTempStateRoot();
  const runId = "no-setsid-cleanup";
  const runDir = path.join(stateRoot, runId);
  const evidenceDir = path.join(runDir, "evidence");
  const evidenceFile = path.join(evidenceDir, "proof.txt");
  fs.mkdirSync(evidenceDir, { recursive: true });
  fs.writeFileSync(evidenceFile, "proof-artifact\n", "utf8");

  // Spawn a child process in the SAME process group as the caller (no setsid).
  const dummyChild = spawn(process.execPath, ["-e", "setTimeout(() => {}, 30000)"], {
    stdio: "ignore",
  });
  const childExited = new Promise<void>((resolve) => {
    dummyChild.once("exit", () => resolve());
  });
  const childPid = dummyChild.pid!;
  const callerPgid = getProcessPgid(process.pid);

  // Even if PGID is populated with the caller's PGID (simulating legacy/non-isolated run),
  // ISOLATED_PGID=0 and caller-PGID guard must prevent killing the caller's process group.
  fs.writeFileSync(
    path.join(runDir, "state.env"),
    [
      `RUN_ID=${runId}`,
      `PID=${childPid}`,
      `PGID=${callerPgid}`,
      "ISOLATED_PGID=0",
      "PORT=3498",
      "URL=http://127.0.0.1:3498",
      "MODE=dev",
      `GIT_SHA=${getHeadSha()}`,
      `REPO_ROOT=${REPO_ROOT}`,
      `LOG_FILE=${path.join(runDir, "server.log")}`,
      `EVIDENCE_DIR=${evidenceDir}`,
    ].join("\n") + "\n",
    "utf8"
  );

  try {
    const res = runVerify(["cleanup", "--run-id", runId], stateRoot);
    assert.equal(res.status, 0, res.stderr);
    await Promise.race([
      childExited,
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("recorded child PID did not exit")), 2000)
      ),
    ]);
    assert.equal(isProcessAlive(childPid), false, "recorded child PID must be stopped");
    assert.equal(
      fs.existsSync(path.join(runDir, "state.env")),
      false,
      "state.env must be removed after cleanup"
    );
    assert.equal(
      fs.existsSync(evidenceFile),
      true,
      "evidence directory contents must survive cleanup"
    );

    const checkEv = runVerify(["check-evidence", "--run-id", runId], stateRoot);
    assert.equal(checkEv.status, 0, checkEv.stderr);
    assert.match(checkEv.stdout, /proof\.txt/);
  } finally {
    try {
      dummyChild.kill("SIGKILL");
    } catch {
      // already exited
    }
    fs.rmSync(stateRoot, { recursive: true, force: true });
  }
});

test("lab-verify.sh doctor fails on wrong port owner, Next.js error markers, or missing identity, and passes when healthy", async () => {
  const stateRoot = makeTempStateRoot();
  const sha = getHeadSha();

  const writeState = (runId: string, pid: number, port: number) => {
    const runDir = path.join(stateRoot, runId);
    const evidenceDir = path.join(runDir, "evidence");
    fs.mkdirSync(evidenceDir, { recursive: true });
    fs.writeFileSync(
      path.join(runDir, "state.env"),
      [
        `RUN_ID=${runId}`,
        `PID=${pid}`,
        "PGID=",
        "ISOLATED_PGID=0",
        `PORT=${port}`,
        `URL=http://127.0.0.1:${port}`,
        "MODE=dev",
        `GIT_SHA=${sha}`,
        `REPO_ROOT=${REPO_ROOT}`,
        `LOG_FILE=${path.join(runDir, "server.log")}`,
        `EVIDENCE_DIR=${evidenceDir}`,
      ].join("\n") + "\n",
      "utf8"
    );
  };

  try {
    // 1. Healthy server owned by recorded PID -> DOCTOR_STATUS=HEALTHY
    const healthySrv = await startChildHttpServer("healthy");
    try {
      writeState("doctor-healthy", healthySrv.pid, healthySrv.port);
      const res = runVerify(["doctor", "--run-id", "doctor-healthy"], stateRoot);
      assert.equal(res.status, 0, `${res.stdout}\n${res.stderr}`);
      assert.match(res.stdout, /DOCTOR_STATUS=HEALTHY/);

      // 2. Wrong port owner (different alive PID recorded in state.env) -> MUST FAIL
      const unrelatedChild = spawn(process.execPath, ["-e", "setTimeout(() => {}, 30000)"], {
        stdio: "ignore",
      });
      try {
        writeState("doctor-wrong-owner", unrelatedChild.pid!, healthySrv.port);
        const wrongOwner = runVerify(["doctor", "--run-id", "doctor-wrong-owner"], stateRoot);
        assert.notEqual(wrongOwner.status, 0);
        assert.doesNotMatch(wrongOwner.stdout, /DOCTOR_STATUS=HEALTHY/);
        assert.match(wrongOwner.stderr, /does not belong to run/i);
      } finally {
        unrelatedChild.kill("SIGKILL");
      }
    } finally {
      healthySrv.stop();
    }

    // 3. HTTP 200 with Next.js error/fallback marker on /arena -> MUST FAIL
    const errorSrv = await startChildHttpServer("next-error");
    try {
      writeState("doctor-next-error", errorSrv.pid, errorSrv.port);
      const res = runVerify(["doctor", "--run-id", "doctor-next-error"], stateRoot);
      assert.notEqual(res.status, 0);
      assert.doesNotMatch(res.stdout, /DOCTOR_STATUS=HEALTHY/);
      assert.match(res.stderr, /Next\.js error\/fallback/i);
    } finally {
      errorSrv.stop();
    }

    // 4. HTTP 200 with missing home identity -> MUST FAIL
    const brokenHomeSrv = await startChildHttpServer("missing-home-identity");
    try {
      writeState("doctor-broken-home", brokenHomeSrv.pid, brokenHomeSrv.port);
      const res = runVerify(["doctor", "--run-id", "doctor-broken-home"], stateRoot);
      assert.notEqual(res.status, 0);
      assert.doesNotMatch(res.stdout, /DOCTOR_STATUS=HEALTHY/);
      assert.match(res.stderr, /missing home identity/i);
    } finally {
      brokenHomeSrv.stop();
    }
  } finally {
    fs.rmSync(stateRoot, { recursive: true, force: true });
  }
});
