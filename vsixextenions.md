
# VSIX Extension for Web Application Development

A powerful VS Code extension that reads and processes input files to generate required frontend, backend, and database code.

## Overview

This VSIX extension is designed to assist full-stack web developers in creating and enhancing web applications based on provided requirements. The extension automates the process of generating code by analyzing Jira descriptions, acceptance criteria, Figma designs, and integrating them into your application.

## Features

### 1. File Upload Support
- Upload Jira description text files
- Upload acceptance criteria text files
- Upload Figma design files
- Specify web application folder path

### 2. Code Generation
- Reads and analyzes the uploaded files
- Generates code for the specified features based on the provided details

### 3. Technology Stack
- **Frontend:** React.js (latest version)
- **Backend:** ASP.NET Core APIs (latest version)
- **Database:** MongoDB
- **Containerization:** Docker Desktop (if necessary) for database

### 4. Integration
- Automatically integrates the generated code into the specified web application folder

## Workflow

### 1. Input
- Jira description text file
- Acceptance criteria text file
- Figma design files
- Web application folder path

### 2. Processing
- AI-powered analysis of input files
- Code generation based on requirements
- Integration with existing codebase

### 3. Output
- Generated code added to specified web application folder
- Code compliance with provided acceptance criteria

## Future Enhancements

- Support for additional frontend frameworks (Angular, Vue.js)
- Support for additional backend frameworks
- Integration with other project management tools (Trello, Asana)
- Enhanced AI capabilities for more complex code generation

## Notes

- Ensure Docker Desktop is installed and running if MongoDB is required
- The extension uses AI to analyze input files and generate code
- This document serves as a blueprint for developing the VSIX extension