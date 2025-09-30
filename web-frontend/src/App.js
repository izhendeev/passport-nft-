import { useState } from "react";
import React from "react";
import {gql, useMutation, useLazyQuery, useSubscription} from "@apollo/client";
import { Card, Typography, Button, Table, Layout, Modal, Form, Input, Space, Alert, Descriptions} from 'antd';

const { Title } = Typography;

const GET_ALL_PASSPORTS = gql`
  query AllPassports {
    allPassports {
      tokenId {
        id
      }
      owner
      prompt
      story
      achievements
      score
      networks
      createdAt
    }
  }
`;

const MINT_PASSPORT = gql`
  mutation MintPassport(
    $tokenId: TokenIdInput!
    $owner: AccountOwner!
    $prompt: String!
    $story: String!
  ) {
    mint(tokenId: $tokenId, owner: $owner, prompt: $prompt, story: $story)
  }
`;

const TRANSFER_PASSPORT = gql`
  mutation TransferPassport($tokenId: TokenIdInput!, $newOwner: AccountOwner!) {
    transfer(tokenId: $tokenId, newOwner: $newOwner)
  }
`;

const ADD_ACHIEVEMENT = gql`
  mutation AddAchievement($tokenId: TokenIdInput!, $achievement: String!) {
    addAchievement(tokenId: $tokenId, achievement: $achievement)
  }
`;

const ADD_NETWORK = gql`
  mutation AddNetwork($tokenId: TokenIdInput!, $chainId: ChainId!) {
    addNetwork(tokenId: $tokenId, chainId: $chainId)
  }
`;

const INCREASE_SCORE = gql`
  mutation IncreaseScore($tokenId: TokenIdInput!, $amount: Int!) {
    increaseScore(tokenId: $tokenId, amount: $amount)
  }
`;

const NOTIFICATION_SUBSCRIPTION = gql`
  subscription Notifications($chainId: ID!) {
    notifications(chainId: $chainId)
  }
`;

const formatTokenId = (id) => {
  if (!id) {
    return '';
  }
  if (Array.isArray(id)) {
    return id.map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  return id;
};

const normalizeTokenId = (id) => {
  if (!id) {
    return [];
  }
  if (Array.isArray(id)) {
    return id;
  }
  const hex = id.replace(/\s+/g, '');
  if (hex.length % 2 !== 0) {
    return [];
  }
  const bytes = [];
  for (let i = 0; i < hex.length; i += 2) {
    const byte = parseInt(hex.slice(i, i + 2), 16);
    if (Number.isNaN(byte)) {
      return [];
    }
    bytes.push(byte);
  }
  return bytes;
};

const formatList = (value) => {
  if (!value || !value.length) {
    return '—';
  }
  return value
    .map((item) => (typeof item === 'string' ? item : JSON.stringify(item)))
    .join(', ');
};

function App({ chainId, owner }) {
  // Error
  const [transferError, setTransferError] = useState("");
  const [mintError, setMintError] = useState("");
  const [achievementError, setAchievementError] = useState('');
  const [networkError, setNetworkError] = useState('');
  const [scoreError, setScoreError] = useState('');

  // Dialog control
  const [isMintOpen, setMintOpen] = useState(false);
  const [isTransferOpen, setTransferOpen] = useState(false);
  const [isManageOpen, setManageOpen] = useState(false);

  // Transfer dialog
  const [tokenID, setTokenID] = useState('');
  const [transferForm] = Form.useForm();

  // Mint dialog
  const [mintForm] = Form.useForm();

  // Manage dialog
  const [achievementForm] = Form.useForm();
  const [networkForm] = Form.useForm();
  const [scoreForm] = Form.useForm();
  const [selectedPassport, setSelectedPassport] = useState(null);

  let [
    fetchPassports,
    { data: passportsData, called: passportsCalled, loading: passportsLoading },
  ] = useLazyQuery(GET_ALL_PASSPORTS, {
    fetchPolicy: "network-only",
  });

  const [transferPassport, { loading: transferLoading }] = useMutation(TRANSFER_PASSPORT, {
    onError: (error) => setTransferError("Transfer Error: " + error.message),
    onCompleted: () => {
      handleTransferClose();
      fetchPassports(); // Refresh passports list
    },
  });

  const [mintPassport, { loading: mintLoading }] = useMutation(MINT_PASSPORT, {
    onError: (error) => setMintError("Mint Error: " + error.message),
    onCompleted: () => {
      handleMintClose();
      fetchPassports(); // Refresh passports list
    },
  });

  const [addAchievement, { loading: achievementLoading }] = useMutation(
    ADD_ACHIEVEMENT,
    {
      onError: (error) => setAchievementError("Add achievement error: " + error.message),
      onCompleted: () => {
        setAchievementError('');
        achievementForm.resetFields();
        fetchPassports();
      },
    }
  );

  const [addNetwork, { loading: networkLoading }] = useMutation(ADD_NETWORK, {
    onError: (error) => setNetworkError("Add network error: " + error.message),
    onCompleted: () => {
      setNetworkError('');
      networkForm.resetFields();
      fetchPassports();
    },
  });

  const [increaseScore, { loading: scoreLoading }] = useMutation(INCREASE_SCORE, {
    onError: (error) => setScoreError("Increase score error: " + error.message),
    onCompleted: () => {
      setScoreError('');
      scoreForm.resetFields();
      fetchPassports();
    },
  });

  if (!passportsCalled) {
    void fetchPassports();
  }

  useSubscription(NOTIFICATION_SUBSCRIPTION, {
    variables: { chainId: chainId },
    onData: () => fetchPassports(), // Refresh on new notifications
  });

  React.useEffect(() => {
    if (!isManageOpen || !selectedPassport?.token_id || !passportsData) {
      return;
    }
    const updated = passportsData.allPassports.find((passport) => {
      const tokenIdRaw = passport?.tokenId?.id;
      const tokenId = formatTokenId(tokenIdRaw);
      return tokenId === selectedPassport.token_id;
    });
    if (!updated) {
      return;
    }
    const tokenIdRaw = updated?.tokenId?.id;
    const tokenId = formatTokenId(tokenIdRaw);
    const normalized = {
      key: tokenId,
      token_id: tokenId,
      owner: updated.owner,
      prompt: updated.prompt,
      story: updated.story,
      achievements: updated.achievements ?? [],
      score: updated.score ?? 0,
      networks: updated.networks ?? [],
      created_at: updated.createdAt,
      raw_token_id: tokenIdRaw,
    };
    const shouldUpdate =
      JSON.stringify(normalized) !== JSON.stringify(selectedPassport);
    if (shouldUpdate) {
      setSelectedPassport(normalized);
    }
  }, [isManageOpen, selectedPassport?.token_id, passportsData]);

  const handleMintOpen = () => setMintOpen(true);
  const handleMintClose = () => {
    setMintOpen(false);
    resetMintDialog();
  }

  const handleTransferOpen = (token_id) => {
    setTokenID(token_id);
    setTransferError('');
    transferForm.setFieldsValue({
      token_id: formatTokenId(token_id),
      target_owner: '',
    });
    setTransferOpen(true);
  };
  const handleTransferClose = () => {
    setTransferOpen(false);
    resetTransferDialog();
  }

  const handleManageOpen = (passport) => {
    const normalized = {
      key: passport.token_id,
      token_id: passport.token_id,
      owner: passport.owner,
      prompt: passport.prompt,
      story: passport.story,
      achievements: passport.achievements ?? [],
      score: passport.score ?? 0,
      networks: passport.networks ?? [],
      created_at: passport.created_at,
      raw_token_id: passport.raw_token_id ?? passport.token_id,
    };
    setSelectedPassport(normalized);
    setAchievementError('');
    setNetworkError('');
    setScoreError('');
    achievementForm.resetFields();
    networkForm.resetFields();
    scoreForm.resetFields();
    setManageOpen(true);
  };

  const handleManageClose = () => {
    setManageOpen(false);
    setSelectedPassport(null);
    achievementForm.resetFields();
    networkForm.resetFields();
    scoreForm.resetFields();
    setAchievementError('');
    setNetworkError('');
    setScoreError('');
  };

  const selectedTokenIdBytes = () =>
    normalizeTokenId(selectedPassport?.raw_token_id ?? selectedPassport?.token_id);

  const resetMintDialog = () => {
    setMintError("");
    mintForm.resetFields();
  };

  // Placeholder for form submission logic
  const handleMintSubmit = () => {
    setMintError('');
    mintForm
      .validateFields()
      .then((values) => {
        const tokenIdBytes = Array.from(
          window.crypto.getRandomValues(new Uint8Array(16))
        );

        return mintPassport({
          variables: {
            tokenId: {
              id: tokenIdBytes,
            },
            owner: `${owner}`,
            prompt: values.prompt,
            story: values.story,
          },
        }).then((r) => console.log("Passport minted: " + JSON.stringify(r, null, 2)));
      })
      .catch(() => undefined);
  };

  const resetTransferDialog = () => {
    setTokenID("");
    setTransferError("");
    transferForm.resetFields();
  };

  const handleTransferSubmit = () => {
    transferForm
      .validateFields()
      .then((values) => {
        const tokenIdBytes = normalizeTokenId(tokenID);

        if (!tokenIdBytes.length) {
          setTransferError('Invalid token id');
          return;
        }

        setTransferError('');

        return transferPassport({
          variables: {
            tokenId: {
              id: tokenIdBytes,
            },
            newOwner: `${values.target_owner}`,
          },
        }).then((r) =>
          console.log("Passport transferred: " + JSON.stringify(r, null, 2))
        );
      })
      .catch(() => undefined);
  };

  const handleAchievementSubmit = () => {
    if (!selectedPassport) {
      return;
    }
    achievementForm
      .validateFields()
      .then((values) => {
        const tokenIdBytes = selectedTokenIdBytes();
        if (!tokenIdBytes.length) {
          setAchievementError('Invalid token id');
          return;
        }
        setAchievementError('');
        return addAchievement({
          variables: {
            tokenId: {
              id: tokenIdBytes,
            },
            achievement: values.achievement,
          },
        });
      })
      .catch(() => undefined);
  };

  const handleNetworkSubmit = () => {
    if (!selectedPassport) {
      return;
    }
    networkForm
      .validateFields()
      .then((values) => {
        const tokenIdBytes = selectedTokenIdBytes();
        if (!tokenIdBytes.length) {
          setNetworkError('Invalid token id');
          return;
        }
        setNetworkError('');
        return addNetwork({
          variables: {
            tokenId: {
              id: tokenIdBytes,
            },
            chainId: values.chain_id,
          },
        });
      })
      .catch(() => undefined);
  };

  const handleScoreSubmit = () => {
    if (!selectedPassport) {
      return;
    }
    scoreForm
      .validateFields()
      .then((values) => {
        const tokenIdBytes = selectedTokenIdBytes();
        if (!tokenIdBytes.length) {
          setScoreError('Invalid token id');
          return;
        }
        const amount = Number(values.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
          setScoreError('Amount must be a positive number');
          return;
        }
        setScoreError('');
        return increaseScore({
          variables: {
            tokenId: {
              id: tokenIdBytes,
            },
            amount,
          },
        });
      })
      .catch(() => undefined);
  };


  const columns = [
    {
      title: 'Token Id',
      dataIndex: 'token_id',
      key: 'token_id',
      render: (value, record) => <span style={{ fontFamily: 'monospace' }}>{value}</span>,
    },
    {
      title: 'Owner',
      dataIndex: 'owner',
      key: 'owner',
    },
    {
      title: 'Prompt',
      dataIndex: 'prompt',
      key: 'prompt',
    },
    {
      title: 'Story',
      dataIndex: 'story',
      key: 'story',
      render: (value) => <span>{value}</span>,
    },
    {
      title: 'Score',
      dataIndex: 'score',
      key: 'score',
    },
    {
      title: 'Achievements',
      dataIndex: 'achievements',
      key: 'achievements',
      render: (value = []) => value.length,
    },
    {
      title: 'Networks',
      dataIndex: 'networks',
      key: 'networks',
      render: (value = []) => value.length,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, passport) => (
        <Space>
          <Button onClick={() => handleTransferOpen(passport.raw_token_id ?? passport.token_id)}>
            Transfer
          </Button>
          <Button onClick={() => handleManageOpen(passport)}>
            Manage
          </Button>
        </Space>
      ),
    },
  ];

  const userInfoItems = [
    {
      key: 'account',
      label: 'Account',
      children: owner,
    },
    {
      key: 'chain',
      label: 'Chain',
      children: chainId,
    }
  ];

  return (
    <Layout sx={{ mt: 4, overflowX: 'auto' }}>
      <Card sx={{ minWidth: 'auto', width: '100%', mx: 'auto', my: 2 }}>
        <Title>Linera Passport</Title>
        <Space
          direction="vertical"
          style={{
            display: 'flex',
          }}
        >
          <Descriptions title="User Info" items={userInfoItems} column={1} />

          <Typography style={{ fontWeight: 'bold' }} variant="h6">Passports:</Typography>
          <Table
            columns={columns}
            loading={passportsLoading}
            dataSource={passportsData
              ? passportsData.allPassports.map((passport) => {
                  const tokenIdRaw = passport?.tokenId?.id;
                  const tokenId = formatTokenId(tokenIdRaw);
                  return {
                    key: tokenId,
                    token_id: tokenId,
                    owner: passport.owner,
                    prompt: passport.prompt,
                    story: passport.story,
                    achievements: passport.achievements ?? [],
                    score: passport.score ?? 0,
                    networks: passport.networks ?? [],
                    created_at: passport.createdAt,
                    raw_token_id: tokenIdRaw,
                  };
                })
              : []}
          />

          <Button type="primary" onClick={handleMintOpen}>Mint Passport</Button>
        </Space>

        <Modal title="Mint Passport" open={isMintOpen} footer={null} onCancel={handleMintClose}>
          <Form
            name="mint"
            labelCol={{
              span: 8,
            }}
            wrapperCol={{
              span: 16,
            }}
            style={{
              maxWidth: 600,
            }}
            form={mintForm}
            autoComplete="off"
            disabled={mintLoading}
          >
            <Space
                direction="vertical"
                style={{
                  display: 'flex',
                }}
            >
              {mintError ? (
                  <Alert
                      message="Error"
                      description={mintError}
                      type="error"
                      showIcon
                  />
              ) : null}
              <Form.Item
                label="Prompt"
                name="prompt"
                rules={[
                  {
                    required: true,
                    message: 'Please provide a prompt',
                  },
                ]}
              >
                <Input />
              </Form.Item>

              <Form.Item
                label="Story"
                name="story"
                rules={[
                  {
                    required: true,
                    message: 'Please provide a story',
                  },
                ]}
              >
                <Input.TextArea rows={4} />
              </Form.Item>
            </Space>
            <Form.Item
                wrapperCol={{
                  offset: 8,
                  span: 16,
                }}
            >
              <Space>
                <Button type="primary" onClick={handleMintSubmit} loading={mintLoading}>
                  Submit
                </Button>
                <Button onClick={handleMintClose}>
                Cancel
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Modal>

        <Modal title="Transfer Passport" open={isTransferOpen} footer={null} onCancel={handleTransferClose}>
          <Form name="transfer"
            labelCol={{
              span: 8,
            }}
            wrapperCol={{
              span: 16,
            }}
            style={{
              maxWidth: 600,
            }}
            form={transferForm}
            autoComplete="off"
            disabled={transferLoading}
          >
            {transferError ? (
              <Alert
                message="Error"
                description={transferError}
                type="error"
                showIcon
              />
            ) : null}
            <Form.Item
              label="Token Id"
              name="token_id"
            >
              <Input disabled />
            </Form.Item>

            <Form.Item
              label="New Owner"
              name="target_owner"
              rules={[
                {
                  required: true,
                  message: 'Please input the new owner!',
                },
              ]}
            >
              <Input />
            </Form.Item>

            <Form.Item
              wrapperCol={{
                offset: 8,
                span: 16,
              }}
            >
              <Space>
                <Button type="primary" onClick={handleTransferSubmit} loading={transferLoading}>
                  Submit
                </Button>
                <Button onClick={handleTransferClose}>
                  Cancel
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </Modal>

        <Modal
          title="Manage Passport"
          open={isManageOpen}
          footer={null}
          onCancel={handleManageClose}
          width={700}
        >
          {selectedPassport ? (
            <Space direction="vertical" style={{ display: 'flex' }}>
              <Descriptions
                title="Details"
                column={1}
                items={[
                  {
                    key: 'tokenId',
                    label: 'Token Id',
                    children: formatTokenId(selectedPassport.token_id),
                  },
                  {
                    key: 'owner',
                    label: 'Owner',
                    children: selectedPassport.owner,
                  },
                  {
                    key: 'prompt',
                    label: 'Prompt',
                    children: selectedPassport.prompt,
                  },
                  {
                    key: 'story',
                    label: 'Story',
                    children: selectedPassport.story,
                  },
                  {
                    key: 'createdAt',
                    label: 'Created At',
                    children: selectedPassport.created_at ?? '—',
                  },
                  {
                    key: 'score',
                    label: 'Score',
                    children: selectedPassport.score,
                  },
                  {
                    key: 'achievements',
                    label: 'Achievements',
                    children: formatList(selectedPassport.achievements ?? []),
                  },
                  {
                    key: 'networks',
                    label: 'Networks',
                    children: formatList(selectedPassport.networks ?? []),
                  },
                ]}
              />

              <Card title="Add Achievement" size="small">
                <Space direction="vertical" style={{ display: 'flex' }}>
                  {achievementError ? (
                    <Alert
                      message="Error"
                      description={achievementError}
                      type="error"
                      showIcon
                    />
                  ) : null}
                  <Form form={achievementForm} layout="vertical" disabled={achievementLoading}>
                    <Form.Item
                      label="Achievement"
                      name="achievement"
                      rules={[
                        { required: true, message: 'Please enter an achievement description' },
                      ]}
                    >
                      <Input />
                    </Form.Item>
                    <Button type="primary" onClick={handleAchievementSubmit} loading={achievementLoading}>
                      Add Achievement
                    </Button>
                  </Form>
                </Space>
              </Card>

              <Card title="Add Network" size="small">
                <Space direction="vertical" style={{ display: 'flex' }}>
                  {networkError ? (
                    <Alert
                      message="Error"
                      description={networkError}
                      type="error"
                      showIcon
                    />
                  ) : null}
                  <Form form={networkForm} layout="vertical" disabled={networkLoading}>
                    <Form.Item
                      label="Chain Id"
                      name="chain_id"
                      rules={[
                        { required: true, message: 'Please enter the chain id' },
                      ]}
                    >
                      <Input />
                    </Form.Item>
                    <Button type="primary" onClick={handleNetworkSubmit} loading={networkLoading}>
                      Add Network
                    </Button>
                  </Form>
                </Space>
              </Card>

              <Card title="Increase Score" size="small">
                <Space direction="vertical" style={{ display: 'flex' }}>
                  {scoreError ? (
                    <Alert
                      message="Error"
                      description={scoreError}
                      type="error"
                      showIcon
                    />
                  ) : null}
                  <Form form={scoreForm} layout="vertical" disabled={scoreLoading}>
                    <Form.Item
                      label="Amount"
                      name="amount"
                      rules={[
                        { required: true, message: 'Please enter an amount' },
                      ]}
                    >
                      <Input type="number" min={1} />
                    </Form.Item>
                    <Button type="primary" onClick={handleScoreSubmit} loading={scoreLoading}>
                      Increase Score
                    </Button>
                  </Form>
                </Space>
              </Card>
            </Space>
          ) : null}
        </Modal>
      </Card>
    </Layout >
  );
}

export default App;
