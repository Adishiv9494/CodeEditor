
const express = require("express");
const cors = require("cors");
const app = express();
const path = require("path");
const fs = require("fs");
const { exec, spawn } = require("child_process");

app.use(cors());
app.use(express.json());
app.use("/codemirror-5.65.19", express.static(path.join(__dirname, "codemirror-5.65.19")));

app.get("/", function (req, res) {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.post("/compile", function (req, res) {
    const { code, input, lang } = req.body;

    try {
        if (lang === "Cpp") {
            const fileName = "program.cpp";
            fs.writeFileSync(fileName, code);

            exec(`g++ ${fileName} -o program`, (compileErr, stdout, stderr) => {
                if (compileErr || stderr) {
                    return res.send({ output: `Compilation Error:\n${stderr || compileErr.message}` });
                }

                if (!input) {
                    exec("./program", (runErr, stdout, stderr) => {
                        fs.unlinkSync(fileName);
                        fs.unlinkSync("program");
                        if (runErr || stderr) {
                            return res.send({ output: `Runtime Error:\n${stderr || runErr.message}` });
                        }
                        return res.send({ output: stdout });
                    });
                } else {
                    const run = spawn("./program");
                    let outputData = "", errorData = "";

                    run.stdin.write(input);
                    run.stdin.end();

                    run.stdout.on("data", data => outputData += data);
                    run.stderr.on("data", data => errorData += data);

                    run.on("close", () => {
                        fs.unlinkSync(fileName);
                        fs.unlinkSync("program");

                        if (errorData) {
                            return res.send({ output: `Runtime Error:\n${errorData}` });
                        }

                        return res.send({ output: outputData });
                    });
                }
            });
        }

        else if (lang === "Java") {
            const match = code.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
            const className = match ? match[1] : null;

            if (!className) {
                return res.send({ output: "Error: Could not find public class name." });
            }

            const javaFile = `${className}.java`;
            fs.writeFileSync(javaFile, code);

            exec(`javac ${javaFile}`, (compileErr, stdout, stderr) => {
                if (compileErr || stderr) {
                    return res.send({ output: `Compilation Error:\n${stderr || compileErr.message}` });
                }

                if (!input) {
                    exec(`java ${className}`, (runErr, stdout, stderr) => {
                        fs.unlinkSync(javaFile);
                        fs.unlinkSync(`${className}.class`);
                        if (runErr || stderr) {
                            return res.send({ output: `Runtime Error:\n${stderr || runErr.message}` });
                        }
                        return res.send({ output: stdout });
                    });
                } else {
                    const run = spawn("java", [className]);
                    let outputData = "", errorData = "";

                    run.stdin.write(input);
                    run.stdin.end();

                    run.stdout.on("data", data => outputData += data);
                    run.stderr.on("data", data => errorData += data);

                    run.on("close", () => {
                        fs.unlinkSync(javaFile);
                        fs.unlinkSync(`${className}.class`);

                        if (errorData) {
                            return res.send({ output: `Runtime Error:\n${errorData}` });
                        }

                        return res.send({ output: outputData });
                    });
                }
            });
        }

        else if (lang === "Python") {
            const fileName = "script.py";
            fs.writeFileSync(fileName, code);

            if (!input) {
                exec(`python ${fileName}`, (runErr, stdout, stderr) => {
                    fs.unlinkSync(fileName);
                    if (runErr || stderr) {
                        return res.send({ output: `Runtime Error:\n${stderr || runErr.message}` });
                    }
                    return res.send({ output: stdout });
                });
            } else {
                const run = spawn("python", [fileName]);
                let outputData = "", errorData = "";

                run.stdin.write(input);
                run.stdin.end();

                run.stdout.on("data", data => outputData += data);
                run.stderr.on("data", data => errorData += data);

                run.on("close", () => {
                    fs.unlinkSync(fileName);
                    if (errorData) {
                        return res.send({ output: `Runtime Error:\n${errorData}` });
                    }

                    return res.send({ output: outputData });
                });
            }
        }

        else {
            res.send({ output: "Unsupported language selected." });
        }
    } catch (e) {
        console.error("Internal Server Error:", e);
        res.send({ output: "Internal server error occurred." });
    }
});

app.listen(8000, () => console.log("Server running on http://localhost:8000"));
