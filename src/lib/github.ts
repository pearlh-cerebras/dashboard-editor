import { Octokit } from "octokit";

function getOctokit() {
  return new Octokit({ auth: process.env.GITHUB_TOKEN });
}

export async function getRepoFiles(
  repo: string,
  branch: string,
  path: string
): Promise<{ path: string; content: string }[]> {
  const octokit = getOctokit();
  const [owner, repoName] = repo.split("/");

  try {
    const { data: tree } = await octokit.rest.git.getTree({
      owner,
      repo: repoName,
      tree_sha: branch,
      recursive: "true",
    });

    const files: { path: string; content: string }[] = [];
    for (const item of tree.tree) {
      if (
        item.type === "blob" &&
        item.path &&
        (path === "" || item.path.startsWith(path)) &&
        /\.(tsx?|jsx?|css|html|json|md)$/.test(item.path)
      ) {
        try {
          const { data } = await octokit.rest.repos.getContent({
            owner,
            repo: repoName,
            path: item.path,
            ref: branch,
          });
          if ("content" in data && data.content) {
            files.push({
              path: item.path,
              content: Buffer.from(data.content, "base64").toString("utf-8"),
            });
          }
        } catch {
          // skip files we can't read
        }
      }
    }
    return files;
  } catch {
    return [];
  }
}

export async function createBranchAndCommit(
  repo: string,
  baseBranch: string,
  newBranch: string,
  files: { path: string; content: string }[],
  commitMessage: string
): Promise<string> {
  const octokit = getOctokit();
  const [owner, repoName] = repo.split("/");

  // Get the latest commit SHA on the base branch
  const { data: ref } = await octokit.rest.git.getRef({
    owner,
    repo: repoName,
    ref: `heads/${baseBranch}`,
  });
  const baseSha = ref.object.sha;

  // Create new branch
  await octokit.rest.git.createRef({
    owner,
    repo: repoName,
    ref: `refs/heads/${newBranch}`,
    sha: baseSha,
  });

  // Get the base tree
  const { data: baseCommit } = await octokit.rest.git.getCommit({
    owner,
    repo: repoName,
    commit_sha: baseSha,
  });

  // Create blobs for each file
  const treeItems = await Promise.all(
    files.map(async (file) => {
      const { data: blob } = await octokit.rest.git.createBlob({
        owner,
        repo: repoName,
        content: file.content,
        encoding: "utf-8",
      });
      return {
        path: file.path,
        mode: "100644" as const,
        type: "blob" as const,
        sha: blob.sha,
      };
    })
  );

  // Create new tree
  const { data: newTree } = await octokit.rest.git.createTree({
    owner,
    repo: repoName,
    base_tree: baseCommit.tree.sha,
    tree: treeItems,
  });

  // Create commit
  const { data: newCommit } = await octokit.rest.git.createCommit({
    owner,
    repo: repoName,
    message: commitMessage,
    tree: newTree.sha,
    parents: [baseSha],
  });

  // Update branch ref
  await octokit.rest.git.updateRef({
    owner,
    repo: repoName,
    ref: `heads/${newBranch}`,
    sha: newCommit.sha,
  });

  return newCommit.sha;
}

export async function createPullRequest(
  repo: string,
  baseBranch: string,
  headBranch: string,
  title: string,
  body: string
): Promise<string> {
  const octokit = getOctokit();
  const [owner, repoName] = repo.split("/");

  const { data: pr } = await octokit.rest.pulls.create({
    owner,
    repo: repoName,
    title,
    body,
    head: headBranch,
    base: baseBranch,
  });

  return pr.html_url;
}
