"use client";

import { Component, type ReactNode } from "react";

/** 3D is an extra: if it fails to load or to draw, the page has to carry on without it. */
export class Guard extends Component<{ onFail: () => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
