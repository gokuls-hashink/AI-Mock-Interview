
import React, { useEffect, useState } from "react";
import {
  Card,
  Form,
  Input,
  Select,
  InputNumber,
  Button,
  Row,
  Col,
  Checkbox,
  Typography,
  Space,
  Divider,
  message,
  Table,
  Popconfirm,
  Tag,
} from "antd";

import {
  SaveOutlined,
  ReloadOutlined,
  EditOutlined,
  DeleteOutlined,
} from "@ant-design/icons";

import {
  createConfiguration,
  getConfigurations,
  updateConfiguration,
  deleteConfiguration,
} from "../../../../services/interviewConfigurationService";

import "./InterviewConfiguration.css";

const { Title, Text } = Typography;
const { TextArea } = Input;

const topicOptions = {
  Python: [
    "Python Fundamentals",
    "Data Types and Collections",
    "Variables and Operators",
    "Functions",
    "Object-Oriented Programming",
    "Exception Handling",
    "File Handling",
    "Modules and Packages",
    "Data Structures",
    "Problem Solving",
  ],
  Java: [
    "Java Fundamentals",
    "JVM, JDK and JRE",
    "Data Types and Variables",
    "Control Statements",
    "Object-Oriented Programming",
    "Collections Framework",
    "Exception Handling",
    "Multithreading",
    "Strings and Arrays",
    "Problem Solving",
  ],
};

const initialInstructions = `You are Lumi, a professional technical interviewer.

Ask only one conceptual question at a time.
Wait for the learner's response before asking the next question.
Do not reveal answers or provide hints.
Keep questions relevant to the selected programming language, topics and difficulty level.
Maintain a professional and friendly interview experience.`;

const defaultValues = {
  title: "Python Technical Interview",
  language: "Python",
  description:
    "Technical interview to evaluate programming knowledge and problem-solving skills.",
  difficulty: "Intermediate",
  duration: 30,
  questionCount: 10,
  status: "Active",
  topics: [],
  instructions: initialInstructions,
};

const InterviewConfiguration = () => {
  const [form] = Form.useForm();

  const [language, setLanguage] = useState("Python");
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [configurations, setConfigurations] = useState([]);
  const [editingConfiguration, setEditingConfiguration] =
    useState(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Fetch saved configurations from PostgreSQL.
  const loadConfigurations = async () => {
    try {
      setLoading(true);

      const data = await getConfigurations();

      setConfigurations(data || []);
    } catch (error) {
      message.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfigurations();
  }, []);

  const handleLanguageChange = (value) => {
    setLanguage(value);
    setSelectedTopics([]);

    form.setFieldsValue({
      language: value,
      topics: [],
      title: `${value} Technical Interview`,
    });
  };

  const handleReset = () => {
    form.resetFields();
    form.setFieldsValue(defaultValues);

    setLanguage("Python");
    setSelectedTopics([]);
    setEditingConfiguration(null);

    message.info("Form has been reset.");
  };

  // Create or update configuration.
  const handleSubmit = async (values) => {
    try {
      setSaving(true);

      const configuration = {
        title: values.title,
        language: values.language,
        description: values.description,
        difficulty: values.difficulty,
        duration: Number(values.duration),
        questionCount: Number(values.questionCount),
        status: values.status,
        topics: values.topics || [],
        instructions: values.instructions,
      };

      if (editingConfiguration) {
        await updateConfiguration(
          editingConfiguration.id,
          configuration
        );

        message.success(
          `${values.language} configuration updated successfully.`
        );
      } else {
        await createConfiguration(configuration);

        message.success(
          `${values.language} configuration saved successfully.`
        );
      }

      setEditingConfiguration(null);
      setLanguage("Python");
      setSelectedTopics([]);

      form.resetFields();
      form.setFieldsValue(defaultValues);

      await loadConfigurations();
    } catch (error) {
      message.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  // Load a saved configuration into the form.
  const handleEdit = (record) => {
    setEditingConfiguration(record);

    setLanguage(record.language);
    setSelectedTopics(record.topics || []);

    form.setFieldsValue({
      title: record.title,
      language: record.language,
      description: record.description,
      difficulty: record.difficulty,
      duration: record.duration,
      questionCount: record.questionCount,
      status: record.status,
      topics: record.topics || [],
      instructions: record.instructions,
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Delete a saved configuration.
  const handleDelete = async (id) => {
    try {
      await deleteConfiguration(id);

      message.success("Configuration deleted successfully.");

      if (editingConfiguration?.id === id) {
        handleReset();
      }

      await loadConfigurations();
    } catch (error) {
      message.error(error.message);
    }
  };

  const columns = [
    {
      title: "Interview",
      dataIndex: "title",
      key: "title",
    },
    {
      title: "Language",
      dataIndex: "language",
      key: "language",
    },
    {
      title: "Difficulty",
      dataIndex: "difficulty",
      key: "difficulty",
    },
    {
      title: "Duration",
      dataIndex: "duration",
      key: "duration",
      render: (duration) => `${duration} mins`,
    },
    {
      title: "Questions",
      dataIndex: "questionCount",
      key: "questionCount",
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (status) => (
        <Tag color={status === "Active" ? "green" : "default"}>
          {status}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            Edit
          </Button>

          <Popconfirm
            title="Delete configuration?"
            description="This action cannot be undone."
            onConfirm={() => handleDelete(record.id)}
            okText="Delete"
            cancelText="Cancel"
          >
            <Button
              danger
              type="text"
              icon={<DeleteOutlined />}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="interview-config-page">
      <div className="config-heading">
        <div>
          <Text className="config-eyebrow">
            ADMINISTRATION
          </Text>

          <Title level={2}>
            Interview Configuration
          </Title>

          <Text className="config-subtitle">
            Create and manage AI technical interview settings.
          </Text>
        </div>

        <div className="config-heading-tag">
          <span className="status-dot" />
          Admin Panel
        </div>
      </div>

      <Form
        form={form}
        layout="vertical"
        initialValues={defaultValues}
        onFinish={handleSubmit}
      >
        <Card className="config-card" variant="borderless">
          <div className="section-heading">
            <div className="section-number">01</div>

            <div>
              <Title level={4}>Basic Information</Title>
              <Text type="secondary">
                Enter the basic details of the interview.
              </Text>
            </div>
          </div>

          <Row gutter={[20, 8]}>
            <Col xs={24} md={12}>
              <Form.Item
                label="Interview Title"
                name="title"
                rules={[
                  {
                    required: true,
                    message: "Please enter an interview title",
                  },
                ]}
              >
                <Input
                  size="large"
                  placeholder="Enter interview title"
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label="Programming Language"
                name="language"
                rules={[
                  {
                    required: true,
                    message: "Please select a language",
                  },
                ]}
              >
                <Select
                  size="large"
                  onChange={handleLanguageChange}
                  options={[
                    { label: "Python", value: "Python" },
                    { label: "Java", value: "Java" },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col span={24}>
              <Form.Item
                label="Description"
                name="description"
                rules={[
                  {
                    required: true,
                    message: "Please enter a description",
                  },
                ]}
              >
                <TextArea
                  rows={3}
                  placeholder="Describe the purpose of this interview"
                  showCount
                  maxLength={300}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          <div className="section-heading">
            <div className="section-number">02</div>

            <div>
              <Title level={4}>Interview Settings</Title>
              <Text type="secondary">
                Configure the interview duration and difficulty.
              </Text>
            </div>
          </div>

          <Row gutter={[20, 8]}>
            <Col xs={24} sm={12} md={6}>
              <Form.Item
                label="Difficulty Level"
                name="difficulty"
                rules={[{ required: true }]}
              >
                <Select
                  size="large"
                  options={[
                    { label: "Beginner", value: "Beginner" },
                    { label: "Intermediate", value: "Intermediate" },
                    { label: "Advanced", value: "Advanced" },
                  ]}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} md={6}>
              <Form.Item
                label="Duration (Minutes)"
                name="duration"
                rules={[{ required: true, message: "Enter duration" }]}
              >
                <InputNumber
                  size="large"
                  min={5}
                  max={180}
                  className="full-width"
                  placeholder="30"
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} md={6}>
              <Form.Item
                label="Number of Questions"
                name="questionCount"
                rules={[
                  {
                    required: true,
                    message: "Enter question count",
                  },
                ]}
              >
                <InputNumber
                  size="large"
                  min={1}
                  max={100}
                  className="full-width"
                  placeholder="10"
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} md={6}>
              <Form.Item
                label="Status"
                name="status"
                rules={[{ required: true }]}
              >
                <Select
                  size="large"
                  options={[
                    { label: "Active", value: "Active" },
                    { label: "Inactive", value: "Inactive" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider />

          <div className="section-heading">
            <div className="section-number">03</div>

            <div>
              <Title level={4}>Interview Topics</Title>
              <Text type="secondary">
                Select the topics Lumi should cover during the interview.
              </Text>
            </div>
          </div>

          <Form.Item
            name="topics"
            rules={[
              {
                validator: (_, value) =>
                  value && value.length > 0
                    ? Promise.resolve()
                    : Promise.reject(
                        new Error("Select at least one topic")
                      ),
              },
            ]}
          >
            <Checkbox.Group
              value={selectedTopics}
              onChange={(values) => {
                setSelectedTopics(values);
                form.setFieldValue("topics", values);
              }}
              className="topic-grid"
            >
              {topicOptions[language].map((topic) => (
                <Checkbox
                  key={topic}
                  value={topic}
                  className="topic-checkbox"
                >
                  {topic}
                </Checkbox>
              ))}
            </Checkbox.Group>
          </Form.Item>

          <Divider />

          <div className="section-heading">
            <div className="section-number">04</div>

            <div>
              <Title level={4}>
                AI Interviewer Instructions
              </Title>
              <Text type="secondary">
                Define how Lumi should conduct the interview.
              </Text>
            </div>
          </div>

          <Form.Item
            name="instructions"
            rules={[
              {
                required: true,
                message: "Please enter AI interviewer instructions",
              },
            ]}
          >
            <TextArea
              rows={7}
              showCount
              maxLength={2000}
              placeholder="Enter instructions for Lumi..."
            />
          </Form.Item>

          <div className="config-footer">
            <Space>
              <Button
                size="large"
                icon={<ReloadOutlined />}
                onClick={handleReset}
              >
                Reset
              </Button>

              <Button
                type="primary"
                size="large"
                htmlType="submit"
                loading={saving}
                icon={<SaveOutlined />}
              >
                {editingConfiguration
                  ? "Update Configuration"
                  : "Save Configuration"}
              </Button>
            </Space>
          </div>
        </Card>
      </Form>

      <Card
        className="config-card"
        variant="borderless"
        style={{ marginTop: 24 }}
      >
        <div className="section-heading">
          <div className="section-number">05</div>

          <div>
            <Title level={4}>Saved Configurations</Title>
            <Text type="secondary">
              Manage your existing Python and Java interview settings.
            </Text>
          </div>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={configurations}
          loading={loading}
          pagination={false}
          scroll={{ x: 850 }}
          locale={{
            emptyText: "No interview configurations saved yet.",
          }}
        />
      </Card>
    </div>
  );
};

export default InterviewConfiguration;
